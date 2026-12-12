"""竜の巣（ぷちぷち育成）の通しテスト（Playwright / python）
使い方:  python3 tests/test_puchi.py [--no-shots] [名前の一部]"""
import json
import sys
import time

from playwright.sync_api import sync_playwright
from helpers import (BROKEN, NO_STORAGE, check, new_page, no_overflow, pwa_checks,
                     shot, start_server, stored, common_checks)
import helpers
helpers.KEY = "puchi-ikusei.v2"

R = "puchi-ikusei/"
DAY = "window.__PUCHI_HOUR = 12;"
NIGHT = "window.__PUCHI_HOUR = 22;"


def seed(state=None, tut=True, extra=None):
    d = {"settings": {"se": False, "bgm": False}, "tutorial": {"puchi": tut}}
    if state is not None:
        d["games"] = {"puchi": {"extra": {"state": state if isinstance(state, str) else json.dumps(state)}}}
    if extra:
        d.update(extra)
    return json.dumps(d)


def base_state(**kw):
    s = {"v": 1, "wallet": 0, "lastSeen": int(time.time() * 1000), "up": {"tap": 0, "idle": 0, "luck": 0},
         "pet": {"stage": 0, "exp": 0, "tapExp": 0, "idleExp": 0, "food": {"berry": 0, "fish": 0, "leaf": 0}, "name": "", "sp": "", "born": 0},
         "dex": {}, "raised": 0, "fed": {}, "taps": 0}
    for k, v in kw.items():
        s[k] = v
    return s


def S(pg):
    return pg.evaluate("__puchi.state()")


def V(pg):
    return pg.evaluate("__puchi.view()")


def close_name(pg):
    pg.wait_for_timeout(950)
    if pg.is_visible("#namebox"):
        pg.click("#namebox [data-close]")


def open_page(browser, base, storage=None, init=DAY, **kw):
    ctx, pg = new_page(browser, base, storage=storage, init=init, **kw)
    pg.goto(base + R)
    pg.evaluate("__puchi.stopTimers()")  # 1びょうごとの ほうちを とめて 数を きっちり
    return ctx, pg


def test_first_and_growth(browser, base):
    print("[1] はじめて → お手本 → たまご → あかちゃん → こども → おとな → 図鑑")
    ctx, pg = new_page(browser, base, init=DAY)
    pg.goto(base + R)
    check("最初の1回は お手本が出る", pg.is_visible("#tut"))
    pg.wait_for_selector("#tut-actions:not([hidden])", timeout=15000)
    pg.click("#tut-start")
    pg.evaluate("__puchi.stopTimers()")
    check("お手本を見たことを保存", stored(pg)["tutorial"].get("puchi") is True)
    s = S(pg)
    check("卵から・幼竜まで あと 100 弱（遊び方を見ている間の放置分だけ）", s["pet"]["stage"] == 0 and s["wallet"] < 40 and "幼竜まで あと" in pg.inner_text("#gtext"), (s["wallet"], pg.inner_text("#gtext")))
    check("広告や 課金の ことばが ない", helpers.no_ads_words(pg.inner_text("body")))
    shot(pg, "puchi-egg.png")
    # タップ（画面を ほんとうに タップ）
    w0 = S(pg)["wallet"]
    for _ in range(5):
        pg.tap("#stage")
    check("タップで 魔素が たまる（5タップ＝5）・数字が とぶ・ぷにっと はずむ", abs(S(pg)["wallet"] - w0 - 5) < 1e-6 and pg.locator("#stage .pnum").count() >= 1 and "puni" in pg.get_attribute("#pet", "class"))
    check("タップした日に スタンプ", "puchi" in stored(pg)["stamps"].get(pg.evaluate("HM.today()"), []))
    pg.evaluate("__puchi.tap(%d)" % (100 - int(S(pg)["pet"]["exp"])))
    check("100で 幼竜に（孵化）", S(pg)["pet"]["stage"] == 1 and "孵化" in pg.inner_text("#say"))
    pg.wait_for_selector("#namebox:not([hidden])", timeout=3000)
    check("孵化したら 名前を きく", "名前をつける" in pg.inner_text("#namebox"))
    pg.fill("#name-in", "ぽこた")
    pg.click("#name-ok")
    check("名前を つける（表示・保存・実績）", pg.inner_text("#pet-name") == "ぽこた" and S(pg)["pet"]["name"] == "ぽこた" and "name" in stored(pg)["badges"]["puchi"])
    pg.evaluate("__puchi.tapExp(3000 - __puchi.state().pet.exp)")
    check("3,000で 若竜に", S(pg)["pet"]["stage"] == 2 and pg.locator("#steps li.now").inner_text().endswith("若竜"))
    check("大きな数は 万・億で表示（12,345→1.23万・3億）", pg.evaluate("[__puchi.big(12345), __puchi.big(3e8), __puchi.big(999)]") == ["1.23万", "3.00億", "999"])
    pg.evaluate("__puchi.tapExp(54000 - __puchi.state().pet.exp - 1)")
    check("54,000 の 手前では まだ 若竜", S(pg)["pet"]["stage"] == 2)
    pg.evaluate("__puchi.tapExp(1)")
    s = S(pg)
    check("54,000で 成竜に・タップだけ・餌なし → 疾風竜", s["pet"]["stage"] == 3 and s["pet"]["sp"] == "pyon", s["pet"])
    check("図鑑に のる・育てた 1頭・実績（孵化・成竜）", s["dex"].get("pyon", {}).get("n") == 1 and s["raised"] == 1
          and all(b in stored(pg)["badges"]["puchi"] for b in ("hatch", "adult1")))
    check("成竜の欄：「次の卵を育てる」・加護の説明", pg.is_visible("#adult-box") and "疾風竜" in pg.inner_text("#adult-text") and "加護" in pg.inner_text("#adult-text"))
    check("竜の加護 ×1.25（図鑑1種 +20%・1頭 +5%）", abs(V(pg)["bless"] - 1.25) < 1e-9 and "×1.25" in pg.inner_text("#rate"), pg.inner_text("#rate"))
    pg.wait_for_timeout(2600)
    shot(pg, "puchi-adult.png")
    w = S(pg)["wallet"]
    pg.evaluate("__puchi.tap(10)")
    check("成竜になっても タップで 魔素は たまる（育ちは 止まる）", S(pg)["wallet"] == w + 10 and S(pg)["pet"]["exp"] == s["pet"]["exp"])
    pg.click("#new-egg")
    s = S(pg)
    check("次の卵：卵に もどる・魔素と 図鑑は 残る", s["pet"]["stage"] == 0 and s["pet"]["exp"] == 0 and s["wallet"] == w + 10 and s["dex"].get("pyon"))
    nd = pg.evaluate("[__puchi.need(1), __puchi.need(2), __puchi.need(3)]")
    check("次の卵は 大きい（必要な育ち ×2.3：幼竜 230・若竜 6,900・成竜 124,200）", nd == [230, 6900, 124200] and "幼竜まで あと 230" in pg.inner_text("#gtext"), (nd, pg.inner_text("#gtext")))
    ctx.close()


def test_species(browser, base):
    print("[2] 育て方（タップの多さ・放置・エサ3種）で 別の 種類に そだつ")
    ctx, pg = open_page(browser, base, storage=seed())
    table = pg.evaluate("""(function(){ var o={}; ['none','berry','fish','leaf'].forEach(function(f){ ['tap','mix','idle'].forEach(function(s){ o[f+'/'+s]=__puchi.speciesFor(f,s); }); }); return o; })()""")
    print("    " + " ".join("%s=%s" % kv for kv in table.items()))
    check("12の 組み合わせで 10種 すべてに なれる", len(set(table.values())) == 10 and table["none/tap"] == "pyon" and table["none/idle"] == "suya" and table["leaf/idle"] == "kame", table)
    ctx.close()
    cases = [
        ("タップだけ・エサなし", [], "tap", "pyon"),
        ("ほうちだけ・エサなし", [], "idle", "suya"),
        ("はんぶんずつ・エサなし", [], "mix", "mochi"),
        ("タップ・いちご", ["berry"], "tap", "kotori"),
        ("ほうち・いちご", ["berry"], "idle", "hana"),
        ("タップ・さかな", ["fish", "fish", "leaf"], "tap", "pen"),
        ("ほうち・さかな", ["fish"], "idle", "kujira"),
        ("タップ・はっぱ", ["leaf"], "tap", "ryu"),
        ("はんぶんずつ・はっぱ", ["leaf"], "mix", "kinoko"),
        ("ほうち・はっぱ", ["leaf", "berry", "leaf"], "idle", "kame"),
    ]
    ctx, pg = open_page(browser, base, storage=seed())
    got = []
    for name, foods, sty, want in cases:
        pg.evaluate("__puchi.give(10000)")
        for f in foods:
            pg.evaluate("__puchi.buy(%s)" % json.dumps(f))
        need = pg.evaluate("Math.ceil(__puchi.need(3) - __puchi.state().pet.exp)")
        if sty == "tap":
            pg.evaluate("__puchi.tapExp(%d)" % need)
        elif sty == "idle":
            pg.evaluate("__puchi.idleExp(%d)" % need)
        else:
            pg.evaluate("__puchi.tapExp(%d); __puchi.idleExp(%d)" % (need // 2, need - need // 2))
        sp = S(pg)["pet"]["sp"]
        got.append(sp)
        check("%s → %s" % (name, pg.evaluate("HM.PUCHI_SPECIES_BY[%s].name" % json.dumps(want))), sp == want, (sp, V(pg)))
        close_name(pg)
        pg.click("#new-egg")
    s = S(pg)
    check("図鑑 10/10・実績（餌3種・図鑑3・5・完成）", len(s["dex"]) == 10 and all(b in stored(pg)["badges"]["puchi"] for b in ("food3", "dex3", "dex5", "dex10")))
    pg.evaluate("__puchi.give(100); __puchi.buy('fish')")
    check("深海魚を与えた卵 → 青い光（lean=fish）", V(pg)["lean"] == "fish" and "#3db3ff" in pg.inner_html("#pet"))
    check("加護 ×3.5（10種・10頭）・実績「竜舎の主」", abs(V(pg)["bless"] - 3.5) < 1e-9 and "raised10" in stored(pg)["badges"]["puchi"], V(pg))
    ctx.close()


def test_dex(browser, base):
    print("[3] 図鑑：シルエット・ヒントが 少しずつ・共有文")
    ctx, pg = open_page(browser, base, storage=seed(base_state()))
    pg.click("#open-dex")
    check("はじめは すべて シルエット・手がかり ？？？", pg.locator("#dex .dex-item").count() == 10 and pg.locator("#dex .dex-item.got").count() == 0
          and pg.inner_text("#dex").count("？？？（竜を育てると判明）") == 10)
    pg.click("#dex [data-close]")
    ctx.close()
    ctx, pg = open_page(browser, base, storage=seed(base_state(dex={"pyon": {"n": 1, "name": "ぽこ", "d": "2026-12-12"}}, raised=1)))
    pg.click("#open-dex")
    txt = pg.inner_text('#dex [data-sp="kame"]')
    check("1頭 育てると 手がかり1（餌）", "霊草を好む" in txt and "放置" not in txt, txt)
    got = pg.inner_text('#dex [data-sp="pyon"]')
    check("発見した種：絵・名前（読み）・育てた数・名前・育て方", pg.locator('#dex [data-sp="pyon"].got').count() == 1 and "疾風竜" in got and "しっぷうりゅう" in got and "育てた 1頭" in got and "ぽこ" in got and "とにかくタップ" in got)
    check("共有文：図鑑の数・育てた数", "図鑑 1/10" in pg.inner_text("#share-text") and "育てた竜 1頭" in pg.inner_text("#share-text"))
    ctx.close()
    dex = {k: {"n": 1, "name": "", "d": "2026-12-12"} for k in ("pyon", "mochi", "kotori", "pen")}
    ctx, pg = open_page(browser, base, storage=seed(base_state(dex=dex, raised=4, wallet=1234,
                                                                pet={"stage": 2, "exp": 600, "tapExp": 500, "idleExp": 100, "food": {"berry": 2, "fish": 0, "leaf": 0}, "name": "みみ", "sp": "", "born": 0})))
    pg.click("#open-dex")
    pg.wait_for_timeout(400)
    txt = pg.inner_text('#dex [data-sp="kame"]')
    check("3頭 以上で 手がかり2（育て方）も", "霊草を好む" in txt and "放置が多い" in txt, txt)
    check("図鑑 4/10", pg.inner_text("#dex-count") == "4")
    pg.wait_for_timeout(2000)
    shot(pg, "puchi-dex.png")
    ctx.close()


def test_away(browser, base):
    print("[4] 放置の 計算（閉じて 8時間を こえても 上限）・おかえり")
    now = int(time.time() * 1000)
    ctx, pg = open_page(browser, base, storage=seed(base_state(lastSeen=now - 10 * 3600 * 1000)))
    v = V(pg)
    check("10時間 閉じていた → 8時間分（2×28800＝57,600）", abs(v["awayGain"] - 57600) < 0.01 and abs(S(pg)["wallet"] - 57600) < 0.01, v)
    check("「おかえりなさい 5.76万」・8時間分まで の 説明", pg.is_visible("#okaeri") and pg.inner_text("#okaeri-num") == "5.76万" and "10時間" in pg.inner_text("#okaeri-note") and "8時間分まで" in pg.inner_text("#okaeri-note"), pg.inner_text("#okaeri-note"))
    pg.wait_for_timeout(2400)  # バッジの おしらせが きえるまで
    shot(pg, "puchi-okaeri.png")
    check("一晩（8時間）の 放置で 1頭目が 成竜に（57,600 ≥ 54,000・放置型 → 月影竜）", S(pg)["pet"]["stage"] == 3 and S(pg)["pet"]["sp"] == "suya", S(pg)["pet"])
    pg.click("#okaeri [data-close]")
    ctx.close()
    ctx, pg = open_page(browser, base, storage=seed(base_state(lastSeen=now - 2 * 3600 * 1000, up={"tap": 0, "idle": 2, "luck": 0})))
    v = V(pg)
    check("2時間・巣を広げる Lv2（(2+4)×1.1²＝7.26/秒）→ 52,272", abs(v["awayGain"] - 7.26 * v["awaySec"]) < 1 and abs(v["awaySec"] - 7200) < 15, v)
    ctx.close()
    ctx, pg = open_page(browser, base, storage=seed(base_state(lastSeen=now - 30 * 1000)))
    check("30秒だけ → おかえりは 出ない（60 は 入る）", not pg.is_visible("#okaeri") and abs(V(pg)["awayGain"] - 2 * V(pg)["awaySec"]) < 0.6 and V(pg)["awaySec"] < 45, V(pg))
    ctx.close()
    ctx, pg = open_page(browser, base, storage=seed(base_state(lastSeen=now + 5 * 3600 * 1000)))
    check("時計が もどっていても（みらいの 時刻）ふえない・こわれない", V(pg)["awayGain"] == 0 and S(pg)["wallet"] == 0 and not pg.is_visible("#okaeri"))
    ctx.close()
    # 閉じて ひらきなおす（ほんとうに lastSeen が 保存される）
    ctx, pg = open_page(browser, base, storage=seed(base_state()))
    w0 = S(pg)["wallet"]  # ひらくまでの 一瞬の 放置分（2/秒）が 入ることが ある
    pg.evaluate("__puchi.tap(7); __puchi.save()")
    ls = stored(pg)
    st = json.loads(ls["games"]["puchi"]["extra"]["state"])
    check("保存：魔素・最後に見た時刻", abs(st["wallet"] - w0 - 7) < 1e-6 and w0 < 5 and abs(st["lastSeen"] - time.time() * 1000) < 5000)
    ctx.close()


def test_shop(browser, base):
    print("[5] 強化3種＋餌（値段も効果も 指数で 上がる）")
    ctx, pg = open_page(browser, base, storage=seed(base_state(wallet=5000)))
    prices = pg.evaluate("[__puchi.price('tap'), __puchi.price('idle'), __puchi.price('luck'), __puchi.price('berry')]")
    check("はじめの 値段：爪 100・巣 200・宝物庫 300・餌 30", prices == [100, 200, 300, 30], prices)
    seq = []
    for _ in range(4):
        seq.append(pg.evaluate("__puchi.price('tap')"))
        pg.evaluate("__puchi.buy('tap')")
    check("爪の 値段が ×1.3 ずつ 上がる（%s）" % seq, seq == [100, 130, 169, 220], seq)
    check("爪 Lv4 → 1タップ 7（5×1.08⁴）", V(pg)["tapGain"] == 7)
    w = S(pg)["wallet"]
    pg.evaluate("__puchi.tap(1)")
    check("タップの 魔素が 増える", abs(S(pg)["wallet"] - w - 7) < 0.01)
    big = pg.evaluate("(function(){ var s=__puchi.state(); return [__puchi.price('tap'), 0]; })()")
    fs = []
    for f in ("berry", "fish", "leaf"):
        fs.append(pg.evaluate("__puchi.price(%s)" % json.dumps(f)))
        pg.evaluate("__puchi.buy(%s)" % json.dumps(f))
    check("餌の 値段も ×1.25 ずつ（30→38→47）", fs == [30, 38, 47], fs)
    pg.evaluate("__puchi.buy('idle')")
    check("巣を広げる Lv1 → 放置 4.4/秒", abs(V(pg)["idleRate"] - 4.4) < 1e-9)
    pg.click("#open-up")
    check("強化：3種・Lv 表示", pg.locator("#shop .shop-item").count() == 3 and "Lv4" in pg.inner_text("#shop"))
    pg.click('#shop [data-tab="food"]')
    check("餌：3種（火竜果・深海魚・霊草）・形と 文字で 見分け", pg.locator("#shop .shop-item").count() == 3 and all(x in pg.inner_text("#shop") for x in ("火竜果", "深海魚", "霊草")))
    pg.click('#shop [data-buy="berry"]')
    check("ボタンで 餌を 与える", S(pg)["pet"]["food"]["berry"] == 2)
    pg.click("#shop [data-close]")
    ctx.close()
    ctx, pg = open_page(browser, base, storage=seed(base_state(wallet=5)))
    ok = pg.evaluate("__puchi.buy('tap')")
    pg.click("#open-up")
    check("魔素が 足りないと 買えない（ボタンも 押せない）", ok is False and S(pg)["up"]["tap"] == 0 and pg.locator('#shop [data-buy="tap"][disabled]').count() == 1)
    ctx.close()
    ctx, pg = open_page(browser, base, storage=seed(base_state(wallet=10 ** 15, up={"tap": 60, "idle": 40, "luck": 10})))
    pg.click("#open-up")
    check("最大レベルは「最大」", pg.evaluate("__puchi.buy('tap')") is False and "最大" in pg.inner_text('#shop [data-kind="tap"]'))
    v = V(pg)
    check("指数の伸び：爪 Lv60 で 1タップ %s・巣 Lv40 で 毎秒 %s（大きな数を 万・億で表示）" % (v["tapGain"], round(v["idleRate"])), v["tapGain"] > 5000 and v["idleRate"] > 400 and ("万" in pg.inner_text("#rate") or "億" in pg.inner_text("#rate") or "兆" in pg.inner_text("#wallet")), (v, pg.inner_text("#rate")))
    ctx.close()


def test_night(browser, base):
    print("[6] 夜（20〜6時）は 眠っている・タップで 不機嫌（魔素は 入る）")
    st = base_state(pet={"stage": 2, "exp": 600, "tapExp": 600, "idleExp": 0, "food": {"berry": 0, "fish": 1, "leaf": 0}, "name": "すず", "sp": "", "born": 0})
    ctx, pg = open_page(browser, base, storage=seed(st), init=NIGHT)
    check("22時：夜の 画面・Zzz・眠っている 顔", pg.evaluate("document.body.classList.contains('night')") and pg.is_visible("#zzz") and "|sleep|" in pg.get_attribute("#pet", "data-key"))
    shot(pg, "puchi-night.png")
    w = S(pg)["wallet"]
    pg.tap("#stage")
    check("タップ → 起きて 不機嫌・魔素は 入る", "|grumpy|" in pg.get_attribute("#pet", "data-key") and S(pg)["wallet"] == w + 1 and any(t in pg.inner_text("#say") for t in ("グルル", "眠って", "うなった")))
    for h, night in ((19, False), (20, True), (5, True), (6, False)):
        pg.evaluate("__puchi.setHour(%d)" % h)
        pg.wait_for_timeout(50)
        check("%d時は %s" % (h, "よる" if night else "ひる"), V(pg)["night"] == night)
    ctx.close()
    ctx, pg = open_page(browser, base, storage=seed(base_state()), init=NIGHT)
    check("卵は 夜でも Zzz なし", pg.evaluate("document.body.classList.contains('night')") and not pg.is_visible("#zzz"))
    ctx.close()


def test_growth_sim(browser, base):
    print("[4b] 育つ速さ：本物の 計算で シミュレーション（tools/sim_growth.py）")
    sys.path.insert(0, helpers.REPO + "/tools")
    import sim_growth
    r = sim_growth.run(out=lambda s: print("    " + s), browser=browser, base=base)
    check("1頭目：触って遊べば 5〜10分（1秒3〜4タップ）", 300 <= r["first4"]["sec"] <= 600 and 300 <= r["first3"]["sec"] <= 600, (r["first4"], r["first3"]))
    check("1頭目：放置だけなら 一晩（6〜8時間）", 6 <= r["idle"]["hours"] <= 8, r["idle"])
    ch = r["chain"]
    check("2〜4頭目は 加護・強化で 1頭目より速い", all(x < ch[0] for x in ch[1:4]), ch)
    days = [d["days"] for _, d in r["dex"]]
    check("図鑑10種：よく遊ぶ人で 数日・1日1回でも 1週間ほど（%s 日）" % days, all(days) and 2 <= days[0] <= 4 and days[-1] <= 8, days)


def test_broken_storage(browser, base):
    print("[7] localStorage が空・壊れている・使えない")
    cases = dict(BROKEN)
    cases["空"] = None
    cases["竜の 保存が こわれた"] = seed("{oops", tut=False)
    cases["竜の 中身が へん"] = seed({"wallet": "x", "lastSeen": "?", "up": {"tap": 99, "idle": -3}, "pet": {"stage": 9, "exp": -5, "sp": "zzz", "food": [1]},
                                    "dex": {"zzz": 1, "pyon": {"n": "a"}}, "raised": "q"}, tut=False)
    for name, raw in cases.items():
        ctx, pg = new_page(browser, base, storage=raw, init=DAY)
        pg.goto(base + R)
        if pg.is_visible("#tut"):
            pg.click("#tut-skip")
        pg.evaluate("__puchi.stopTimers()")
        pg.tap("#stage")
        s = S(pg)
        ok = s["wallet"] >= 1 and 0 <= s["pet"]["stage"] <= 3 and s["up"]["tap"] <= 60
        pg.evaluate("__puchi.save()")
        ok = ok and "state" in stored(pg)["games"]["puchi"]["extra"]
        pg.click("#open-dex")
        ok = ok and pg.locator("#dex .dex-item").count() == 10
        check("記録が %s でも 遊べて 保存できる" % name, ok, s)
        ctx.close()
    ctx, pg = new_page(browser, base, init=NO_STORAGE + DAY)
    pg.goto(base + R)
    pg.click("#tut-skip")
    pg.tap("#stage")
    check("localStorage が使えなくても 遊べる", S(pg)["wallet"] >= 1)
    ctx.close()


def test_widths(browser, base):
    print("[8] 幅 320 / 390 / 430：はみ出さない・ボタンが 画面に おさまる")
    st = base_state(wallet=99999, dex={"pyon": {"n": 3, "name": "ながい なまえ", "d": "2026-12-12"}}, raised=3,
                    pet={"stage": 3, "exp": 1000, "tapExp": 1000, "idleExp": 0, "food": {"berry": 0, "fish": 0, "leaf": 0}, "name": "ぽよぽよまる", "sp": "pyon", "born": 0})
    for w, h in ((320, 568), (390, 844), (430, 932)):
        ctx, pg = open_page(browser, base, storage=seed(st), width=w, height=h)
        boxes = pg.evaluate("""Array.from(document.querySelectorAll('#stage, .act, .sub-acts .btn, #new-egg, #open-settings')).map(function(e){ var r=e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, r.height]; })""")
        inside = all(b[0] >= 0 and b[2] <= w + 0.5 and b[3] <= h + 0.5 for b in boxes)
        big = all(b[4] >= 40 for b in boxes)
        ok = no_overflow(pg) and inside and big
        for m in ("shop", "dex", "badges", "stampcard", "stats"):
            pg.evaluate("HM.openModal(%s)" % json.dumps(m))
            ok = ok and no_overflow(pg)
            pg.evaluate("HM.closeModal(%s)" % json.dumps(m))
        if w == 320:
            shot(pg, "puchi-320.png")
        check("幅 %d：はみ出さない・ボタンが 画面内（高さ40px いじょう）" % w, ok, (no_overflow(pg), inside, big, boxes))
        ctx.close()


def test_settings_pwa(browser, base):
    print("[9] 設定・振動・バッジ・ホーム画面用")
    ctx, pg = new_page(browser, base, storage=json.dumps({"tutorial": {"puchi": True}}),
                      init=DAY + "window.__vib=[]; navigator.vibrate=function(p){ window.__vib.push(p); return true; }; window.__notif=0; if (window.Notification) Notification.requestPermission=function(){ window.__notif++; return Promise.resolve('denied'); };")
    pg.goto(base + R)
    pg.evaluate("__puchi.stopTimers()")
    pg.tap("#stage")
    check("BGM が鳴る（さいしょの タップから）", pg.evaluate("HM.sound.isBgmPlaying()"))
    pg.evaluate("__puchi.tap(99)")
    check("振動（孵化したとき・対応端末）", pg.evaluate("window.__vib.length") >= 1)
    check("通知の おねがいを しない", pg.evaluate("window.__notif") == 0)
    close_name(pg)
    pg.click("#open-badges")
    check("実績一覧（11個・孵化）", pg.locator("#badges .badge-item").count() == 11 and pg.locator('#badges [data-badge="hatch"].got').count() == 1)
    pg.click("#badges [data-close]")
    pg.click("#open-settings")
    pg.click('[data-setting="cvd"]')
    check("色の見分けサポート：保存・html.cvd", stored(pg)["settings"]["cvd"] is True and pg.evaluate("document.documentElement.classList.contains('cvd')"))
    pg.click("#settings [data-close]")
    pg.click("#show-tut")
    check("遊び方を もう一度 見られる", pg.is_visible("#tut"))
    pg.click("#tut-skip")
    pwa_checks(pg, R)
    check("トップへのリンクがない", pg.locator("#home-btn").count() == 0)
    common_checks(pg, "竜の巣")
    pg.click("#open-stats")
    stt = pg.inner_text("#puchi-stats").replace("\t", "").replace("\n", "")
    check("記録：累計魔素・毎秒・最大の1タップ・加護・図鑑", "累計魔素" in stt and "竜の加護×1.00" in stt and "図鑑0 / 10" in stt and "通算タップ100回" in stt, stt)
    pg.click("#stats [data-close]")
    ctx.close()


def test_tap_through_modal(browser, base):
    print("[10] 孵化した 直後の 連打で「名前」の まどが すぐ 消えない")
    ctx, pg = open_page(browser, base, storage=seed(base_state()))
    box = pg.locator("#stage").bounding_box()
    for _ in range(99):
        pg.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    pg.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    check("100タップで 孵化", S(pg)["pet"]["stage"] == 1)
    pg.wait_for_selector("#namebox:not([hidden])", timeout=3000)
    pg.mouse.click(5, 5)  # まどの そと（つづけて タップ）
    check("ひらいた 直後の まわりの タップでは とじない", pg.is_visible("#namebox"))
    pg.wait_for_timeout(650)
    pg.mouse.click(5, 5)
    check("すこし たてば まわりの タップで とじる", not pg.is_visible("#namebox"))
    ctx.close()


def test_migrate(browser, base):
    print("[11] hima.v1 からの引き継ぎ（育成中の竜・図鑑・実績・スタンプ）・昼の写真")
    old = json.loads(seed(base_state(wallet=777, raised=2, dex={"pyon": {"n": 1, "name": "ぽこ", "d": "2026-12-11"}, "kame": {"n": 1, "name": "", "d": "2026-12-12"}},
                                     pet={"stage": 2, "exp": 3500, "tapExp": 3000, "idleExp": 500, "food": {"berry": 2, "fish": 0, "leaf": 0}, "name": "べに", "sp": "", "born": 0})))
    old["games"]["tower"] = {"modes": {"normal": {"best": 5}}}
    old["badges"] = {"puchi": {"hatch": "2026-12-11", "dex3": "2026-12-12"}, "tower": {"t10": "2026-12-12"}}
    old["stamps"] = {"2026-12-12": ["tower", "puchi"], "2026-12-11": ["puchi"], "2026-12-10": ["tower"]}
    ctx, pg = new_page(browser, base, legacy=json.dumps(old), init=DAY)
    pg.goto(base + R)
    pg.evaluate("__puchi.stopTimers()")
    s = S(pg)
    d = stored(pg)
    check("引き継ぎ：育成中の竜（べに・若竜・火竜果2）・図鑑2種・2頭", s["pet"]["name"] == "べに" and s["pet"]["stage"] == 2 and s["pet"]["food"]["berry"] == 2 and len(s["dex"]) == 2 and s["raised"] == 2)
    check("引き継ぎ：このゲームの分だけ（実績・スタンプ）", list(d["games"].keys()) == ["puchi"] and set(d["badges"]["puchi"]) >= {"hatch", "dex3"} and "tower" not in d["badges"]
          and set(d["stamps"].keys()) >= {"2026-12-11", "2026-12-12"} and "2026-12-10" not in d["stamps"] and d["from"] == "hima.v1", d)
    check("hima.v1 は残す", stored(pg, "hima.v1")["games"]["tower"]["modes"]["normal"]["best"] == 5)
    check("加護 ×1.5（図鑑2・2頭）", abs(V(pg)["bless"] - 1.5) < 1e-9)
    pg.wait_for_timeout(300)
    shot(pg, "puchi-raise.png")
    ctx.close()


def main():
    srv, base = start_server()
    t0 = time.time()
    only = [a for a in sys.argv[1:] if not a.startswith("--")]
    tests = [test_first_and_growth, test_species, test_dex, test_away, test_growth_sim, test_shop, test_night, test_broken_storage, test_widths, test_settings_pwa, test_tap_through_modal, test_migrate]
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for t in tests:
            if only and not any(o in t.__name__ for o in only):
                continue
            t(browser, base)
        browser.close()
    srv.shutdown()
    sys.exit(helpers.summary(t0))


if __name__ == "__main__":
    main()
