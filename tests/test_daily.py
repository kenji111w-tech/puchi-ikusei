"""今日の試練（1日1回）・結果を画像で保存の確かめ（Playwright / python）
使い方:  python3 tests/test_daily.py
  D1 日本時間の日付・同じ日付なら どの端末でも 同じ並び（光る晶・黒い晶）・日付で かわる
  D2 上の「今日の試練」→ 20秒、光る晶に触れると +1・ちがう晶は しびれ（そのあいだ 触れない）
     竜の育ち・魔素・強化・図鑑は 一切 変わらない（本編の保存 puchi-ikusei.v2 の state が 同じ）
  D3 結果：魔晶の数・証・画像の保存（ダウンロード）。今日の分は puchi-ikusei.daily、ベストは puchi-ikusei.trial
  D4 1日1回：もう一度ひらくと 今日の結果（はじめるは出ない）・始めて閉じた日も もう始まらない・次の日は また挑める
  D5 成竜の「結果を画像で保存」：720x960 PNG（キュッポのしるし・竜の絵）。試練の画像も 720x960
  D6 「今日の試練」「結果を画像で保存」と 右下の刻印が 重ならない（320x568 / 375x667 / 390x844）
写真：/home/claude/ui-refresh/shots/daily-puchi-ikusei*.png"""
import base64
import json
import os
import pathlib
import sys
import time

from playwright.sync_api import sync_playwright
from helpers import check, new_page, start_server, stored
import helpers
from test_puchi import seed, base_state

helpers.KEY = "puchi-ikusei.v2"
R = "puchi-ikusei/"
DKEY = "puchi-ikusei.daily"
BKEY = "puchi-ikusei.trial"
DAY = "window.__PUCHI_HOUR = 12;"
OUT = pathlib.Path(os.environ.get("DAILY_SHOTS", "/home/claude/ui-refresh/shots"))
OUT.mkdir(parents=True, exist_ok=True)
ADULT = base_state(wallet=500, total=60000, pet={"stage": 3, "exp": 60000, "tapExp": 30000, "idleExp": 30000, "food": {"berry": 2, "fish": 0, "leaf": 0},
                                                 "name": "ミナモ", "sp": "kotori", "born": 0},
                   dex={"kotori": {"n": 1, "name": "ミナモ", "d": "2026-12-01"}}, raised=1)


def page(browser, base, st=None, w=390, h=844, init=DAY):
    ctx, pg = new_page(browser, base, w, h, storage=seed(st if st is not None else base_state(wallet=120, total=300)), init=init)
    ctx.set_default_timeout(8000)
    pg.goto(base + R)
    pg.evaluate("__puchi.stopTimers()")
    pg.wait_for_timeout(300)
    return ctx, pg


def ls(pg, key):
    return pg.evaluate("JSON.parse(localStorage.getItem(%s)||'null')" % json.dumps(key))


def main_state(pg):
    s = pg.evaluate("__puchi.state()")
    s.pop("lastSeen", None)
    return s


def cell(pg, i):
    return pg.locator('#tr-grid .tr-cell[data-i="%d"]' % i)


def play_some(pg, n):
    for _ in range(n):
        t = pg.evaluate("__puchi.trial()")
        cell(pg, t["step"][0]).dispatch_event("pointerdown")


def stamp_hit(pg, sel):
    return pg.evaluate("""(sel)=>{const R=e=>e&&e.getClientRects().length?e.getBoundingClientRect():null;
      const st=document.querySelector('.kyb-stamp'); const s=st&&!st.classList.contains('kyb-hide')&&getComputedStyle(st).opacity!=='0'?R(st):null, b=R(document.querySelector(sel));
      return {hit: !!(s&&b&&!(s.right<=b.left||s.left>=b.right||s.bottom<=b.top||s.top>=b.bottom)), stamp: !!s, btn: !!b}}""", sel)


def png_info(pg, expr):
    return pg.evaluate("""(()=>{const c=%s;const g=c.getContext('2d');const px=g.getImageData(142,856,1,1).data;
      return {w:c.width,h:c.height,url:c.toDataURL('image/png'),mark:[px[0],px[1],px[2]]}})()""" % expr)


def test_seq(browser, base):
    print("[D1] 日付で決まる並び")
    ctx, pg = page(browser, base)
    r = pg.evaluate("""(()=>{const K=KyuDaily;return {a:K.jstDate(Date.UTC(2026,11,13,14,59)), b:K.jstDate(Date.UTC(2026,11,13,15,0)),
        s14:__puchi.trSeq('2026-12-14',30), s15:__puchi.trSeq('2026-12-15',30)}})()""")
    check("D1 日本時間の日付（15:00 UTC で 次の日）", r["a"] == "2026-12-13" and r["b"] == "2026-12-14", r)
    check("D1 日付で 並びが かわる", r["s14"] != r["s15"])
    ok = all(x[0] != x[1] and 0 <= x[0] < 9 and -1 <= x[1] < 9 for x in r["s14"]) and all(r["s14"][i][0] != r["s14"][i + 1][0] for i in range(29))
    darks = sum(1 for x in r["s14"] if x[1] >= 0)
    check("D1 光る晶と黒い晶は別・同じ晶は続かない・黒い晶が ときどき（%d/30）" % darks, ok and 3 <= darks <= 18)
    ctx.close()
    b2 = browser  # 別のブラウザの文脈（別の端末のかわり）
    ctx2, pg2 = new_page(b2, base, 375, 667, storage=seed(base_state()), init=DAY, touch=False)
    pg2.goto(base + R)
    check("D1 別の端末でも 同じ日付は 同じ並び", pg2.evaluate("__puchi.trSeq('2026-12-14',30)") == r["s14"])
    ctx2.close()


def test_play(browser, base):
    print("[D2・D3・D4] 試練を遊ぶ・結果・1日1回")
    ctx, pg = page(browser, base, ADULT)
    before = main_state(pg)
    stored_before = stored(pg)["games"]["puchi"]["extra"]["state"]
    check("D2 上に「今日の試練」", pg.is_visible("#open-trial") and "今日の試練" in pg.inner_text("#open-trial"))
    pg.click("#open-trial")
    check("D2 試練の画面（はじめる・竜には影響しない の説明）", pg.is_visible("#trial") and pg.is_visible("#tr-start") and "影響しない" in pg.inner_text("#tr-note"))
    check("D6 試練の画面が出ている間は 刻印を隠す", not stamp_hit(pg, "#tr-start")["stamp"])
    pg.click("#tr-start")
    today = pg.evaluate("KyuDaily.jstDate()")
    seq = pg.evaluate("__puchi.trSeq(%s, 12)" % json.dumps(today))
    t = pg.evaluate("__puchi.trial()")
    check("D2 今日の並びで 始まる（1つ目が 光る）", t["step"] == seq[0] and "lit" in cell(pg, seq[0][0]).get_attribute("class"), (t, seq[0]))
    check("D2 始めた時点で 今日の1回を使った（puchi-ikusei.daily）", (ls(pg, DKEY) or {}).get("started") is True and ls(pg, DKEY)["date"] == today)
    play_some(pg, 5)
    t = pg.evaluate("__puchi.trial()")
    check("D2 光る晶に触れると +1（5回）・次の晶が光る", t["hits"] == 5 and t["step"] == seq[5] and pg.inner_text("#tr-hits") == "5", t)
    wrong = [i for i in range(9) if i != t["step"][0]][0]
    cell(pg, wrong).dispatch_event("pointerdown")
    cell(pg, t["step"][0]).dispatch_event("pointerdown")
    t2 = pg.evaluate("__puchi.trial()")
    check("D2 ちがう晶は しびれ（そのあいだは 光る晶に触れても 数えない）", t2["miss"] == 1 and t2["hits"] == 5 and t2["numb"], t2)
    pg.wait_for_timeout(700)
    play_some(pg, 3)
    check("D2 しびれが とれたら また数える", pg.evaluate("__puchi.trial()")["hits"] == 8)
    pg.evaluate("__puchi.trialEnd()")
    pg.wait_for_selector("#tr-res:not([hidden])")
    d = ls(pg, DKEY)
    b = ls(pg, BKEY)
    check("D3 結果：魔晶 8・証（見習い）", pg.inner_text("#tr-score").startswith("8") and "見習い" in pg.inner_text("#tr-res"), pg.inner_text("#tr-res"))
    check("D3 今日の分 puchi-ikusei.daily（done・8・しびれ1）・ベスト puchi-ikusei.trial", d.get("done") is True and d["score"] == 8 and d["miss"] == 1 and b == {"best": 8, "days": 1, "gold": 0}, (d, b))
    after = main_state(pg)
    check("D2 竜の育ち・魔素・強化・図鑑は 変わらない", before == after, [k for k in before if before[k] != after.get(k)])
    pg.evaluate("__puchi.save()")
    st2 = json.loads(stored(pg)["games"]["puchi"]["extra"]["state"]); st1 = json.loads(stored_before)
    st1.pop("lastSeen"); st2.pop("lastSeen")
    check("D2 本編の保存（puchi-ikusei.v2）の中身も 同じ形・同じ値", st1 == st2)
    check("D3 結果に「結果を画像で保存」", pg.is_visible("#tr-card"))
    pg.wait_for_function("__puchi.petImgReady()")
    info = png_info(pg, "__puchi.trialCard()")
    open(OUT / "daily-puchi-ikusei-card-trial.png", "wb").write(base64.b64decode(info["url"].split(",")[1]))
    check("D5 試練の画像 720x960（キュッポのしるし入り）", info["w"] == 720 and info["h"] == 960 and len(info["url"]) > 20000 and info["mark"][0] > 200 and info["mark"][2] < 120, (info["w"], info["mark"]))
    with pg.expect_download() as dl:
        pg.click("#tr-card")
    name = dl.value.suggested_filename
    check("D3 保存（共有が使えないときは ダウンロード）・ファイル名に 日付", name.startswith("puchi-ikusei-" + today) and name.endswith(".png"), name)
    pg.screenshot(path=str(OUT / "daily-puchi-ikusei-trial.png"))
    for w, h in ((320, 568), (375, 667), (390, 844)):
        pg.set_viewport_size({"width": w, "height": h})
        pg.wait_for_timeout(200)
        pg.locator("#tr-card").scroll_into_view_if_needed()
        r = stamp_hit(pg, "#tr-card")
        check("D6 %dx%d：試練の「結果を画像で保存」と 刻印が 重ならない" % (w, h), not r["hit"], r)
    pg.set_viewport_size({"width": 390, "height": 844})
    pg.click("#tr-close")
    pg.wait_for_timeout(200)
    check("D4 上のボタンに 今日の結果（魔晶 8）", "魔晶 8" in pg.inner_text("#trial-sub"))
    pg.click("#open-trial")
    check("D4 もう一度ひらくと 今日の結果・はじめるは 出ない", pg.is_hidden("#tr-start") and pg.inner_text("#tr-score").startswith("8"))
    pg.click("#tr-close")
    ctx.close()
    # 始めて すぐ閉じた日
    ctx, pg = page(browser, base)
    pg.evaluate("localStorage.setItem(%s, JSON.stringify({date:KyuDaily.jstDate(),started:true,done:false,score:0}))" % json.dumps(DKEY))
    pg.reload(); pg.evaluate("__puchi.stopTimers()")
    pg.click("#open-trial")
    check("D4 始めて閉じた日は もう始まらない", pg.is_hidden("#tr-start") and "あした" in pg.inner_text("#tr-res"))
    pg.click("#tr-close")
    # 次の日
    pg.evaluate("localStorage.setItem(%s, JSON.stringify({date:'2000-01-01',started:true,done:true,score:12}))" % json.dumps(DKEY))
    pg.reload(); pg.evaluate("__puchi.stopTimers()")
    pg.click("#open-trial")
    check("D4 次の日は また挑める", pg.is_visible("#tr-start") and pg.inner_text("#trial-sub") == "")
    pg.click("#tr-start")
    play_some(pg, 2)
    pg.click("#tr-close")  # とちゅうで 閉じる → そこまでで おしまい
    pg.wait_for_timeout(200)
    d = ls(pg, DKEY)
    check("D4 とちゅうで閉じたら そこまでの記録（2）", d.get("done") is True and d["score"] == 2 and pg.evaluate("__puchi.trial()") is None, d)
    ctx.close()


def test_adult_card(browser, base):
    print("[D5・D6] 成竜の画像・刻印")
    ctx, pg = page(browser, base, ADULT)
    check("D5 成竜の箱に「結果を画像で保存」", pg.is_visible("#adult-card"))
    pg.wait_for_function("__puchi.petImgReady()")
    info = png_info(pg, "__puchi.adultCard()")
    open(OUT / "daily-puchi-ikusei-card-adult.png", "wb").write(base64.b64decode(info["url"].split(",")[1]))
    red = pg.evaluate("(()=>{const g=__puchi.adultCard().getContext('2d');const d=g.getImageData(380,380,320,320).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>150&&d[i+1]<90&&d[i+2]<80)n++;return n})()")
    check("D5 成竜の画像 720x960（キュッポのしるし・紅蓮竜の絵）", info["w"] == 720 and info["h"] == 960 and info["mark"][0] > 200 and red > 2000, (info["w"], info["mark"], red))
    with pg.expect_download() as dl:
        pg.click("#adult-card")
    name = dl.value.suggested_filename
    check("D5 保存（ダウンロード）", name.startswith("puchi-ikusei-") and "adult-kotori" in name, name)
    pg.screenshot(path=str(OUT / "daily-puchi-ikusei.png"))
    ctx.close()
    for w, h in ((320, 568), (375, 667), (390, 844)):
        for st in (ADULT, None):
            ctx, pg = page(browser, base, st, w, h)
            pg.wait_for_timeout(300)
            r1 = stamp_hit(pg, "#open-trial")
            r2 = stamp_hit(pg, "#adult-card") if st else {"hit": False}
            fit = pg.evaluate("document.documentElement.scrollHeight <= innerHeight + 1")
            check("D6 %dx%d %s：今日の試練・画像の保存と 刻印が 重ならない・1画面に入る" % (w, h, "成竜" if st else "卵"), not r1["hit"] and not r2["hit"] and fit, (r1, r2, fit))
            ctx.close()


def main():
    srv, base = start_server()
    t0 = time.time()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for t in (test_seq, test_play, test_adult_card):
            t(browser, base)
        browser.close()
    srv.shutdown()
    sys.exit(helpers.summary(t0) if hasattr(helpers, "summary") else 0)


if __name__ == "__main__":
    main()
