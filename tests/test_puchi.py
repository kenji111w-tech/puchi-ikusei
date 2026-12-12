"""④ ぷちぷち育成の通しテスト（Playwright / python）
使い方:  python3 tests/test_puchi.py [--no-shots] [名前の一部]
top（＝choi-asobi）・ほかのゲームと 同じ親フォルダに並べて置くこと。"""
import json
import sys
import time

from playwright.sync_api import sync_playwright
from helpers import (BROKEN, NO_STORAGE, check, new_page, no_overflow, pwa_checks,
                     shot, start_server, stored)
import helpers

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
    check("たまごから・0ぷち・あかちゃんまで あと 50", s["pet"]["stage"] == 0 and pg.inner_text("#wallet") == "0" and "あと 50" in pg.inner_text("#gtext"))
    check("広告や 課金の ことばが ない", helpers.no_ads_words(pg.inner_text("body")))
    shot(pg, "puchi-egg.png")
    # タップ（画面を ほんとうに タップ）
    w0 = S(pg)["wallet"]
    for _ in range(5):
        pg.tap("#stage")
    check("タップで ぷちが たまる（5タップ＝5ぷち）・数字が とぶ・ぷにっと はずむ", abs(S(pg)["wallet"] - w0 - 5) < 1e-6 and pg.locator("#stage .pnum").count() >= 1 and "puni" in pg.get_attribute("#pet", "class"))
    check("タップした日に スタンプ", "puchi" in stored(pg)["stamps"].get(pg.evaluate("HM.today()"), []))
    pg.evaluate("__puchi.tap(%d)" % (50 - int(S(pg)["pet"]["exp"])))
    check("50ぷちで あかちゃんに（うまれた！）", S(pg)["pet"]["stage"] == 1 and "うまれた" in pg.inner_text("#say"))
    pg.wait_for_selector("#namebox:not([hidden])", timeout=3000)
    check("うまれたら なまえを きく", "なまえを つけよう" in pg.inner_text("#namebox"))
    pg.fill("#name-in", "ぽこた")
    pg.click("#name-ok")
    check("なまえを つける（表示・保存・バッジ）", pg.inner_text("#pet-name") == "ぽこた" and S(pg)["pet"]["name"] == "ぽこた" and "name" in stored(pg)["badges"]["puchi"])
    pg.evaluate("__puchi.tap(250)")
    check("300ぷちで こどもに", S(pg)["pet"]["stage"] == 2 and pg.locator("#steps li.now").inner_text().endswith("こども"))
    pg.evaluate("__puchi.tap(700)")
    s = S(pg)
    check("1000ぷちで おとなに・タップだけ・エサなし → ぴょんた", s["pet"]["stage"] == 3 and s["pet"]["sp"] == "pyon", s["pet"])
    check("図鑑に のる・そだてた 1ひき・バッジ（うまれた・おとな）", s["dex"].get("pyon", {}).get("n") == 1 and s["raised"] == 1
          and all(b in stored(pg)["badges"]["puchi"] for b in ("hatch", "adult1")))
    check("おとなの らん：「あたらしい たまご」", pg.is_visible("#adult-box") and "ぴょんた" in pg.inner_text("#adult-text"))
    ex = stored(pg)["games"]["puchi"]["extra"]
    check("トップと 共有：ずかん 1・そだてた 1", ex["dex"] == 1 and ex["raised"] == 1, ex)
    pg.wait_for_timeout(2600)
    shot(pg, "puchi-adult.png")
    w = S(pg)["wallet"]
    pg.evaluate("__puchi.tap(10)")
    check("おとなに なっても タップで ぷちは たまる（そだちは とまる）", S(pg)["wallet"] == w + 10 and S(pg)["pet"]["exp"] == s["pet"]["exp"])
    pg.click("#new-egg")
    s = S(pg)
    check("あたらしい たまご：たまごに もどる・ぷちと 図鑑は のこる", s["pet"]["stage"] == 0 and s["pet"]["exp"] == 0 and s["wallet"] == w + 10 and s["dex"].get("pyon"))
    ctx.close()


def test_species(browser, base):
    print("[2] 育て方（タップの多さ・放置・エサ3種）で 別の 種類に そだつ")
    ctx, pg = open_page(browser, base, storage=seed())
    table = pg.evaluate("""(function(){ var o={}; ['none','berry','fish','leaf'].forEach(function(f){ ['tap','mix','idle'].forEach(function(s){ o[f+'/'+s]=__puchi.speciesFor(f,s); }); }); return o; })()""")
    print("    " + " ".join("%s=%s" % kv for kv in table.items()))
    check("12の 組み合わせで 10しゅ ぜんぶに なれる", len(set(table.values())) == 10 and table["none/tap"] == "pyon" and table["none/idle"] == "suya" and table["leaf/idle"] == "kame", table)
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
        need = 1000 - S(pg)["pet"]["exp"]
        if sty == "tap":
            pg.evaluate("__puchi.tap(%d)" % need)
        elif sty == "idle":
            pg.evaluate("__puchi.idleExp(%d)" % need)
        else:
            pg.evaluate("__puchi.tap(%d); __puchi.idleExp(%d)" % (need // 2, need - need // 2))
        sp = S(pg)["pet"]["sp"]
        got.append(sp)
        check("%s → %s" % (name, pg.evaluate("HM.PUCHI_SPECIES_BY[%s].name" % json.dumps(want))), sp == want, (sp, V(pg)))
        close_name(pg)
        pg.click("#new-egg")
    s = S(pg)
    check("図鑑 10/10・バッジ（エサ3しゅ・ずかん3・5・コンプ）", len(s["dex"]) == 10 and all(b in stored(pg)["badges"]["puchi"] for b in ("food3", "dex3", "dex5", "dex10")))
    pg.evaluate("__puchi.give(100); __puchi.buy('fish')")
    check("さかなを あげた たまご → なみの もよう（lean=fish）", V(pg)["lean"] == "fish" and "#3aa0d8" in pg.inner_html("#pet"))
    ctx.close()


def test_dex(browser, base):
    print("[3] 図鑑：シルエット・ヒントが 少しずつ・共有文")
    ctx, pg = open_page(browser, base, storage=seed(base_state()))
    pg.click("#open-dex")
    check("はじめは ぜんぶ シルエット・ヒント ？？？", pg.locator("#dex .dex-item").count() == 10 and pg.locator("#dex .dex-item.got").count() == 0
          and pg.locator('#dex .dex-pic svg[style*="brightness(0)"]').count() == 10 and pg.inner_text("#dex").count("？？？（そだてると わかる）") == 10)
    pg.click("#dex [data-close]")
    ctx.close()
    ctx, pg = open_page(browser, base, storage=seed(base_state(dex={"pyon": {"n": 1, "name": "ぽこ", "d": "2026-12-12"}}, raised=1)))
    pg.click("#open-dex")
    txt = pg.inner_text('#dex [data-sp="kame"]')
    check("1ひき そだてると ヒント1（エサ）", "はっぱの エサが すき" in txt and "のんびり" not in txt, txt)
    got = pg.inner_text('#dex [data-sp="pyon"]')
    check("みつけた しゅるい：絵・なまえ・そだてた数・なまえ・そだて方", pg.locator('#dex [data-sp="pyon"].got').count() == 1 and "ぴょんた" in got and "そだてた 1ひき" in got and "ぽこ" in got and "たくさん タップ" in got)
    check("共有文：ずかんの数・そだてた数", "ずかん 1/10" in pg.inner_text("#share-text") and "そだてた 1ひき" in pg.inner_text("#share-text"))
    ctx.close()
    dex = {k: {"n": 1, "name": "", "d": "2026-12-12"} for k in ("pyon", "mochi", "kotori", "pen")}
    ctx, pg = open_page(browser, base, storage=seed(base_state(dex=dex, raised=4, wallet=1234,
                                                                pet={"stage": 2, "exp": 600, "tapExp": 500, "idleExp": 100, "food": {"berry": 2, "fish": 0, "leaf": 0}, "name": "みみ", "sp": "", "born": 0})))
    pg.click("#open-dex")
    pg.wait_for_timeout(400)
    txt = pg.inner_text('#dex [data-sp="kame"]')
    check("3ひき いじょうで ヒント2（そだて方）も", "はっぱの エサが すき" in txt and "のんびり" in txt, txt)
    check("ずかん 4/10", pg.inner_text("#dex-count") == "4")
    pg.wait_for_timeout(2000)
    shot(pg, "puchi-dex.png")
    ctx.close()


def test_away(browser, base):
    print("[4] 放置の 計算（閉じて 8時間を こえても 上限）・おかえり")
    now = int(time.time() * 1000)
    ctx, pg = open_page(browser, base, storage=seed(base_state(lastSeen=now - 10 * 3600 * 1000)))
    v = V(pg)
    check("10時間 とじていた → 8時間ぶん（0.1×28800＝2880ぷち）", abs(v["awayGain"] - 2880) < 0.01 and abs(S(pg)["wallet"] - 2880) < 0.01, v)
    check("「おかえり！ 2,880ぷち たまったよ」・8じかんぶん まで の 説明", pg.is_visible("#okaeri") and pg.inner_text("#okaeri-num") == "2,880" and "10じかん" in pg.inner_text("#okaeri-note") and "8じかんぶん まで" in pg.inner_text("#okaeri-note"), pg.inner_text("#okaeri-note"))
    pg.wait_for_timeout(2400)  # バッジの おしらせが きえるまで
    shot(pg, "puchi-okaeri.png")
    check("放置ぶんで そだつ（2880 → おとな・のんびり型 → すやねこ）", S(pg)["pet"]["stage"] == 3 and S(pg)["pet"]["sp"] == "suya", S(pg)["pet"])
    pg.click("#okaeri [data-close]")
    ctx.close()
    ctx, pg = open_page(browser, base, storage=seed(base_state(lastSeen=now - 2 * 3600 * 1000, up={"tap": 0, "idle": 2, "luck": 0})))
    v = V(pg)
    check("2時間・のんびりパワー Lv2（0.3/びょう）→ 2160ぷち", abs(v["awayGain"] - 2160) < 1, v)
    ctx.close()
    ctx, pg = open_page(browser, base, storage=seed(base_state(lastSeen=now - 30 * 1000)))
    check("30びょうだけ → おかえりは 出ない（3ぷちは 入る）", not pg.is_visible("#okaeri") and abs(V(pg)["awayGain"] - 3) < 0.6, V(pg))
    ctx.close()
    ctx, pg = open_page(browser, base, storage=seed(base_state(lastSeen=now + 5 * 3600 * 1000)))
    check("時計が もどっていても（みらいの 時刻）ふえない・こわれない", V(pg)["awayGain"] == 0 and S(pg)["wallet"] == 0 and not pg.is_visible("#okaeri"))
    ctx.close()
    # 閉じて ひらきなおす（ほんとうに lastSeen が 保存される）
    ctx, pg = open_page(browser, base, storage=seed(base_state()))
    pg.evaluate("__puchi.tap(7); __puchi.save()")
    ls = stored(pg)
    st = json.loads(ls["games"]["puchi"]["extra"]["state"])
    check("保存：ぷち・最後に見た時刻", st["wallet"] == 7 and abs(st["lastSeen"] - time.time() * 1000) < 5000)
    ctx.close()


def test_shop(browser, base):
    print("[5] 強化3しゅ＋エサ（値段は 少しずつ 上がる）")
    ctx, pg = open_page(browser, base, storage=seed(base_state(wallet=5000)))
    prices = pg.evaluate("[__puchi.price('tap'), __puchi.price('idle'), __puchi.price('luck'), __puchi.price('berry')]")
    check("はじめの 値段：つよいタップ 30・のんびり 40・ラッキー 60・エサ 10", prices == [30, 40, 60, 10], prices)
    seq = []
    for _ in range(4):
        seq.append(pg.evaluate("__puchi.price('tap')"))
        pg.evaluate("__puchi.buy('tap')")
    check("つよいタップの 値段が 上がる（%s）" % seq, seq == sorted(seq) and len(set(seq)) == 4 and seq[1] < seq[0] * 2, seq)
    check("つよいタップ Lv4 → 1タップ 5ぷち", V(pg)["tapGain"] == 5)
    w = S(pg)["wallet"]
    pg.evaluate("__puchi.tap(1)")
    check("タップの ぷちが ふえる", abs(S(pg)["wallet"] - w - 5) < 0.01)
    fs = []
    for f in ("berry", "fish", "leaf"):
        fs.append(pg.evaluate("__puchi.price(%s)" % json.dumps(f)))
        pg.evaluate("__puchi.buy(%s)" % json.dumps(f))
    check("エサの 値段も 上がる（10→16→22）", fs == [10, 16, 22], fs)
    pg.evaluate("__puchi.buy('idle')")
    check("のんびりパワー → ほうち 0.2/びょう", abs(V(pg)["idleRate"] - 0.2) < 1e-9)
    pg.click("#open-up")
    check("ショップ（つよく）：3しゅ・Lv 表示", pg.locator("#shop .shop-item").count() == 3 and "Lv4" in pg.inner_text("#shop"))
    pg.click('#shop [data-tab="food"]')
    check("ショップ（エサ）：3しゅ（いちご・さかな・はっぱ）・形と 文字で 見分け", pg.locator("#shop .shop-item").count() == 3 and all(x in pg.inner_text("#shop") for x in ("いちご", "さかな", "はっぱ")))
    pg.click('#shop [data-buy="berry"]')
    check("ボタンで エサを かう", S(pg)["pet"]["food"]["berry"] == 2)
    pg.click("#shop [data-close]")
    ctx.close()
    ctx, pg = open_page(browser, base, storage=seed(base_state(wallet=5)))
    ok = pg.evaluate("__puchi.buy('tap')")
    pg.click("#open-up")
    check("ぷちが たりないと かえない（ボタンも おせない）", ok is False and S(pg)["up"]["tap"] == 0 and pg.locator('#shop [data-buy="tap"][disabled]').count() == 1)
    ctx.close()
    ctx, pg = open_page(browser, base, storage=seed(base_state(wallet=10 ** 9, up={"tap": 10, "idle": 0, "luck": 5})))
    pg.click("#open-up")
    check("さいだい レベルは「さいだい」", pg.evaluate("__puchi.buy('tap')") is False and "さいだい" in pg.inner_text('#shop [data-kind="tap"]'))
    ctx.close()


def test_night(browser, base):
    print("[6] 夜（20〜6時）は 寝ている・タップで ちょっと 不機嫌（ぷちは 入る）")
    st = base_state(pet={"stage": 2, "exp": 600, "tapExp": 600, "idleExp": 0, "food": {"berry": 0, "fish": 1, "leaf": 0}, "name": "すず", "sp": "", "born": 0})
    ctx, pg = open_page(browser, base, storage=seed(st), init=NIGHT)
    check("22時：よるの 画面・Zzz・ねている かお", pg.evaluate("document.body.classList.contains('night')") and pg.is_visible("#zzz") and "|sleep|" in pg.get_attribute("#pet", "data-key"))
    shot(pg, "puchi-night.png")
    w = S(pg)["wallet"]
    pg.tap("#stage")
    check("タップ → おきて ちょっと 不機嫌・ぷちは 入る", "|grumpy|" in pg.get_attribute("#pet", "data-key") and S(pg)["wallet"] == w + 1 and any(t in pg.inner_text("#say") for t in ("むにゃ", "ねむい", "よる")))
    for h, night in ((19, False), (20, True), (5, True), (6, False)):
        pg.evaluate("__puchi.setHour(%d)" % h)
        pg.wait_for_timeout(50)
        check("%d時は %s" % (h, "よる" if night else "ひる"), V(pg)["night"] == night)
    ctx.close()
    ctx, pg = open_page(browser, base, storage=seed(base_state()), init=NIGHT)
    check("たまごは よるでも Zzz なし", pg.evaluate("document.body.classList.contains('night')") and not pg.is_visible("#zzz"))
    ctx.close()


def test_broken_storage(browser, base):
    print("[7] localStorage が空・壊れている・使えない")
    cases = dict(BROKEN)
    cases["空"] = None
    cases["ぷちの 保存が こわれた"] = seed("{oops", tut=False)
    cases["ぷちの 中身が へん"] = seed({"wallet": "x", "lastSeen": "?", "up": {"tap": 99, "idle": -3}, "pet": {"stage": 9, "exp": -5, "sp": "zzz", "food": [1]},
                                    "dex": {"zzz": 1, "pyon": {"n": "a"}}, "raised": "q"}, tut=False)
    for name, raw in cases.items():
        ctx, pg = new_page(browser, base, storage=raw, init=DAY)
        pg.goto(base + R)
        if pg.is_visible("#tut"):
            pg.click("#tut-skip")
        pg.evaluate("__puchi.stopTimers()")
        pg.tap("#stage")
        s = S(pg)
        ok = s["wallet"] >= 1 and 0 <= s["pet"]["stage"] <= 3 and s["up"]["tap"] <= 10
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
        boxes = pg.evaluate("""Array.from(document.querySelectorAll('#stage, .act, .sub-acts .btn, #new-egg, #open-settings, #home-btn')).map(function(e){ var r=e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, r.height]; })""")
        inside = all(b[0] >= 0 and b[2] <= w + 0.5 and b[3] <= h + 0.5 for b in boxes)
        big = all(b[4] >= 40 for b in boxes)
        ok = no_overflow(pg) and inside and big
        for m in ("shop", "dex", "badges", "stampcard"):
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
    pg.evaluate("__puchi.tap(49)")
    check("振動（うまれたとき・対応端末）", pg.evaluate("window.__vib.length") >= 1)
    check("通知の おねがいを しない", pg.evaluate("window.__notif") == 0)
    close_name(pg)
    pg.click("#open-badges")
    check("バッジ一覧（④ 7こ・うまれた）", pg.locator("#badges .badge-item").count() == 7 and pg.locator('#badges [data-badge="hatch"].got').count() == 1)
    pg.click("#badges [data-close]")
    pg.click("#open-settings")
    pg.click('[data-setting="cvd"]')
    check("色の見分けサポート：保存・html.cvd", stored(pg)["settings"]["cvd"] is True and pg.evaluate("document.documentElement.classList.contains('cvd')"))
    pg.click("#settings [data-close]")
    pg.click("#show-tut")
    check("あそびかたを もう一度 見られる", pg.is_visible("#tut"))
    pg.click("#tut-skip")
    pwa_checks(pg, R)
    check("トップへの リンク（../choi-asobi/）", pg.get_attribute("#home-btn", "href") == "../choi-asobi/")
    ctx.close()


def test_tap_through_modal(browser, base):
    print("[10] うまれた 直後の 連打で「なまえ」の まどが すぐ きえない")
    ctx, pg = open_page(browser, base, storage=seed(base_state()))
    box = pg.locator("#stage").bounding_box()
    for _ in range(49):
        pg.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    pg.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    check("50タップで うまれる", S(pg)["pet"]["stage"] == 1)
    pg.wait_for_selector("#namebox:not([hidden])", timeout=3000)
    pg.mouse.click(5, 5)  # まどの そと（つづけて タップ）
    check("ひらいた 直後の まわりの タップでは とじない", pg.is_visible("#namebox"))
    pg.wait_for_timeout(650)
    pg.mouse.click(5, 5)
    check("すこし たてば まわりの タップで とじる", not pg.is_visible("#namebox"))
    ctx.close()


def main():
    srv, base = start_server()
    t0 = time.time()
    only = [a for a in sys.argv[1:] if not a.startswith("--")]
    tests = [test_first_and_growth, test_species, test_dex, test_away, test_shop, test_night, test_broken_storage, test_widths, test_settings_pwa, test_tap_through_modal]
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
