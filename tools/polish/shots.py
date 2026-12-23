"""竜の巣 磨き（設定書 v1・大人＝ダーク）の 前後の 写真：
  /home/claude/polish_srv_puchi/{before,after} → shots/polish/<name>_<ver>.png ＋ contact_sheet.png（390x844）
  after のときは dragons_after.png（10種 × 卵・幼竜・若竜・成竜）と faces_after.png（顔 6つ × 3段）も作る
使い方: python3 tools/polish/shots.py [before] [after]
before は 磨く前の コミットを `git archive <rev> | tar -x -C /home/claude/polish_srv_puchi/before` で 置く。after は この リポジトリへの リンク"""
import functools, http.server, socketserver, sys, threading, pathlib, json, base64, time
REPO = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / 'tests'))
import kyuppo_kit_pw as KIT
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
ROOT = '/home/claude/polish_srv_puchi'
OUT = REPO / 'shots' / 'polish'; OUT.mkdir(parents=True, exist_ok=True)
VERS = sys.argv[1:] or ['before', 'after']
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
PORT = srv.server_address[1]
NOW = int(time.time() * 1000)


def state(stage, exp, food=None, tap=0, idle=0, sp='', name='', dex=None, raised=0, wallet=1234, seen=NOW):
    return {"v": 1, "wallet": wallet, "total": wallet * 9, "lastSeen": seen, "up": {"tap": 3, "idle": 2, "luck": 0},
            "pet": {"stage": stage, "exp": exp, "tapExp": tap, "idleExp": idle, "food": food or {"berry": 0, "fish": 0, "leaf": 0}, "name": name, "sp": sp, "born": 0},
            "dex": dex or {}, "raised": raised, "fed": {}, "taps": 100}


def store(st):
    return json.dumps({"v": 2, "settings": {"se": False, "bgm": False}, "tutorial": {"puchi": True},
                       "games": {"puchi": {"extra": {"state": json.dumps(st)}}}})


DEX = {"kotori": {"n": 1, "name": "ほむら", "d": "2026-12-20"}, "pen": {"n": 1, "name": "", "d": "2026-12-21"}, "ryu": {"n": 1, "name": "", "d": "2026-12-22"}}
SCENES = [
    ('1_egg', store(state(0, 45, food={"berry": 1, "fish": 0, "leaf": 0}, tap=40)), 12, None),
    ('2_baby', store(state(1, 900, food={"berry": 2, "fish": 0, "leaf": 0}, tap=800, idle=50, name='ほむら')), 12, 'tap'),
    ('3_young', store(state(2, 20000, food={"berry": 3, "fish": 0, "leaf": 0}, tap=18000, idle=1500, name='ほむら')), 12, 'tap'),
    ('4_adult', store(state(3, 54000, food={"berry": 3, "fish": 0, "leaf": 0}, tap=48000, idle=5000, sp='kotori', name='ほむら', dex=DEX, raised=3)), 12, None),
    ('5_night', store(state(2, 20000, food={"berry": 0, "fish": 3, "leaf": 0}, tap=18000, idle=1500, name='しずく')), 22, None),
    ('6_food', store(state(1, 900, food={"berry": 2, "fish": 0, "leaf": 0}, tap=800, idle=50, name='ほむら', wallet=500)), 12, 'food'),
    ('7_dex', store(state(3, 54000, food={"berry": 3, "fish": 0, "leaf": 0}, tap=48000, idle=5000, sp='kotori', name='ほむら', dex=DEX, raised=3)), 12, 'dex'),
    ('8_okaeri', store(state(2, 20000, food={"berry": 0, "fish": 0, "leaf": 3}, tap=18000, idle=1500, name='みどり', seen=NOW - 3 * 3600 * 1000)), 12, None),
    ('9_trial', store(state(2, 20000, food={"berry": 3, "fish": 0, "leaf": 0}, tap=18000, idle=1500, name='ほむら')), 12, 'trial'),
    ('10_trial_result', store(state(2, 20000, food={"berry": 3, "fish": 0, "leaf": 0}, tap=18000, idle=1500, name='ほむら')), 12, 'trial_end'),
]


def snap(pg, name, ver): pg.screenshot(path=str(OUT / ('%s_%s.png' % (name, ver))))


def svg_grid(pg, js, path):
    url = pg.evaluate(js)
    (OUT / path).write_bytes(base64.b64decode(url.split(',')[1]))


with sync_playwright() as p:
    b = p.chromium.launch()
    for ver in VERS:
        errs = []
        for name, st, hour, act in SCENES:
            ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, locale='ja-JP', timezone_id='Asia/Tokyo', reduced_motion='reduce' if act == 'trial' else 'no-preference')
            ctx.route(KIT.PATTERN, KIT._sync_handler)
            ctx.add_init_script("window.__PUCHI_HOUR=%d; try{ if(!sessionStorage.getItem('__seed')){ localStorage.clear(); localStorage.setItem('puchi-ikusei.v2', %s); sessionStorage.setItem('__seed','1'); } }catch(e){} Math.random=(function(){var s=7;return function(){s=(s*16807)%%2147483647;return (s-1)/2147483646;};})();" % (hour, json.dumps(st)))
            pg = ctx.new_page()
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto('http://127.0.0.1:%d/%s/index.html' % (PORT, ver), wait_until='load')
            pg.evaluate("__puchi.stopTimers()")
            pg.wait_for_timeout(1300)
            if act == 'tap':
                pg.evaluate("__puchi.tap(3)"); pg.wait_for_timeout(120)
            elif act == 'food':
                pg.click('#open-food'); pg.wait_for_timeout(500)
            elif act == 'dex':
                pg.click('#open-dex'); pg.wait_for_timeout(500)
            elif act in ('trial', 'trial_end'):
                pg.click('#open-trial'); pg.wait_for_timeout(300); pg.click('#tr-start'); pg.wait_for_timeout(200)
                for _ in range(7):
                    t = pg.evaluate("__puchi.trial()")
                    pg.click('#tr-grid .tr-cell[data-i="%d"]' % t['step'][0]); pg.wait_for_timeout(60)
                if act == 'trial_end':
                    pg.evaluate("__puchi.trialEnd()"); pg.wait_for_timeout(1500)
                else:
                    pg.wait_for_timeout(200)
            snap(pg, name, ver)
            if ver == 'after' and name == '1_egg':
                svg_grid(pg, '''()=>{ const SP=HM.PUCHI_SPECIES, W=4*170+40, H=SP.length*170+20; const cv=document.createElement('canvas'); cv.width=W; cv.height=H; const c=cv.getContext('2d');
                  c.fillStyle='#1F1B2E'; c.fillRect(0,0,W,H); c.fillStyle='#F3EBDD'; c.font='bold 14px sans-serif';
                  const LE={kotori:'berry',hana:'berry',pen:'fish',kujira:'fish',ryu:'leaf',kinoko:'leaf',kame:'leaf'};
                  const jobs=[]; SP.forEach((sp,r)=>{ for(let st=0;st<4;st++) jobs.push([sp,r,st]); });
                  return Promise.all(jobs.map(([sp,r,st])=>new Promise(res=>{ const img=new Image(); img.onload=()=>{ c.drawImage(img, 30+st*170, 10+r*170, 160, 160); if(st===3) c.fillText(sp.name, 30+st*170+4, 10+r*170+160); res(); };
                    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(HM.petSVG({stage:st, sp:sp.id, lean:LE[sp.id]||'none', crack: st===0 ? 2 : 0, mood: st===3 ? 'proud' : 'normal'}).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" '));}))).then(()=>cv.toDataURL('image/png')); }''', 'dragons_after.png')
                svg_grid(pg, '''()=>{ const MO=['normal','happy','hungry','sleep','proud','sad','grumpy'], ST=[1,2,3], W=MO.length*150+20, H=ST.length*160+20; const cv=document.createElement('canvas'); cv.width=W; cv.height=H; const c=cv.getContext('2d');
                  c.fillStyle='#1F1B2E'; c.fillRect(0,0,W,H); c.fillStyle='#F3EBDD'; c.font='bold 14px sans-serif';
                  const jobs=[]; ST.forEach((st,r)=>MO.forEach((m,k)=>jobs.push([st,r,m,k])));
                  return Promise.all(jobs.map(([st,r,m,k])=>new Promise(res=>{ const img=new Image(); img.onload=()=>{ c.drawImage(img, 10+k*150, 10+r*160, 145, 145); if(r===0) c.fillText(m, 14+k*150, 22); res(); };
                    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(HM.petSVG({stage:st, sp:'kotori', mood:m}).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="145" height="145" '));}))).then(()=>cv.toDataURL('image/png')); }''', 'faces_after.png')
            ctx.close()
        print(ver, 'errors', errs)
    b.close()
names = sorted({f.name.rsplit('_', 1)[0] for f in OUT.glob('*_*.png') if not f.name.startswith(('contact', 'faces', 'dragons'))}, key=lambda s: int(s.split('_')[0]))
TW = 195; TH = 422
font = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', 16)
COLS = 3; cellw = TW * 2 + 24; cellh = TH + 30
rows = (len(names) + COLS - 1) // COLS
sheet = Image.new('RGB', (COLS * cellw + 10, rows * cellh + 10), '#20202a'); d = ImageDraw.Draw(sheet)
for i, n in enumerate(names):
    x0 = 10 + (i % COLS) * cellw; y0 = 10 + (i // COLS) * cellh
    d.text((x0, y0), n + '（左：前／右：後）', fill='#fff', font=font)
    for j, v in enumerate(['before', 'after']):
        f = OUT / ('%s_%s.png' % (n, v))
        if f.exists(): sheet.paste(Image.open(f).convert('RGB').resize((TW, TH)), (x0 + j * (TW + 6), y0 + 24))
sheet.save(OUT / 'contact_sheet.png')
print('sheet', OUT / 'contact_sheet.png')
