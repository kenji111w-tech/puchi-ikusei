# 竜の巣 オリジナル曲 2つ＋ 進化の ファンファーレ（作曲・編曲・音づくり：すべてこのファイルと synth.py で。サンプル素材なし）
# 使い方：python3 puchi_tracks.py [nest care evolve]   → out/puchi-*.wav
#   nest   ＝「竜の 眠る 洞窟」  A マイナー（ドリア風） 66 BPM 16小節（58.2 秒）  夜（20〜6時）の 巣
#             ゆっくりした パッド・ハープの アルペジオ・チェレスタの ふし・遠くの 合唱・低い 弦の 持続音
#   care   ＝「巣の ひだまり」    D メジャー（リディア風の #4） 92 BPM 24小節（62.6 秒）  昼の 巣・今日の試練
#             ハープ・ピチカート・笛の ふし・弦・小さな フレームドラム。少し 明るく、でも 落ちついた 大人の 曲
#   evolve ＝ 進化の ファンファーレ（Bb メジャー・約 4.2 秒・ループしない）  孵化・若竜・成竜に なったとき
#             ティンパニの ロール → 金管の 3連の 前打ち → Eb → F → Bb の 大きな 和音・シンバル
# 和音の 進み方は ジャンルの 型だけ。メロディは 新しく 書いた。nest / care は 前奏なしで 頭から 切れ目なく ループ（余韻を 頭に 重ねる）
import sys, os, time
import numpy as np
import synth
from synth import Song, midi, master, write_wav, SR
from tracks import chord, OUT


def nest():
    S = Song(66, 16 * 4, tail=4.5)
    prog = ['Am9', 'Am9', 'Fmaj7', 'Fmaj7', 'Cmaj7', 'Cmaj7', 'Gsus4', 'G',
            'Am9', 'Am9', 'Dm9', 'Dm9', 'Fmaj7', 'Fmaj7', 'Esus4', 'E']
    for bar, c in enumerate(prog):
        b0 = bar * 4
        root, tones = chord(c, 3)
        if root > midi('E3'):
            root -= 12; tones = [t - 12 for t in tones]
        if bar % 2 == 0 or prog[bar - 1] != c:
            span = 8 if (bar + 1 < 16 and prog[bar + 1] == c) else 4
            for m in tones[:4]:
                S.note('pad', 'pad', b0, span - 0.2, m + 12, 0.5)
            S.note('low', 'strings', b0, span - 0.1, root - 12, 0.55, bright=0.2, att=0.6, rel=0.8)
        # ハープ：上がって 下がる 8分（1小節 8つ）
        arp = [root, tones[1], tones[2], tones[-1], root + 12, tones[-1], tones[2], tones[1]]
        for k, m in enumerate(arp):
            S.note('harp', 'harp', b0 + k * 0.5, 1.6, m + 12, 0.42 if k % 4 else 0.55)
    # チェレスタの ふし（A：1〜8・A'：9〜16）
    mA = ('r/1 E5/1 A5/1.5 B5/.5 C6/2 B5/1 G5/1 A5/3 r/1 '
          'r/1 G5/1 C6/1.5 B5/.5 A5/2 G5/1 E5/1 D5/2 E5/2 '
          'r/1 E5/1 G5/1 C6/1 B5/2 A5/1 G5/1 E5/4 '
          'r/1 D5/1 E5/1 G5/1 A5/2 B5/1 G5/1 F#5/2 B4/2 ')
    mB = ('r/1 E5/1 A5/1.5 B5/.5 C6/2 E6/1 D6/1 C6/3 r/1 '
          'r/1 A5/1 D6/1.5 C6/.5 A5/2 F5/1 E5/1 D5/4 '
          'r/1 C5/1 F5/1 A5/1 G5/2 F5/1 E5/1 C5/4 '
          'r/1 B4/1 D5/1 E5/1 G#5/3 B5/1 E5/4 ')
    S.line('cel', 'celesta', 0, mA, 0.55)
    S.line('cel', 'celesta', 32, mB, 0.58)
    # 遠くの 合唱（9小節目から）と ベルの ひとこと
    for bar, m in ((8, 'A4'), (10, 'F4'), (12, 'A4'), (14, 'G#4')):
        S.note('choir', 'choir', bar * 4, 7.6, m, 0.35)
        S.note('choir', 'choir', bar * 4, 7.6, midi(m) + 7, 0.25)
    for bar in (0, 4, 8, 12):
        S.note('bell', 'glock', bar * 4 + 3.5, 2, 'E6' if bar % 8 == 0 else 'A6', 0.25)
    x = S.mix({'pad': 0.55, 'low': 0.55, 'harp': 0.8, 'cel': 1.0, 'choir': 0.55, 'bell': 0.5},
              {'pad': 0.45, 'low': 0.3, 'harp': 0.4, 'cel': 0.5, 'choir': 0.6, 'bell': 0.6},
              rev_time=3.2, rev_gain=0.45)
    return master(x, drive=1.15), 0.0


def care():
    S = Song(92, 24 * 4, tail=3.5)
    prog = ['D', 'E', 'Bm', 'A', 'G', 'E', 'Asus4', 'A',
            'D', 'E', 'F#m', 'Bm', 'G', 'A', 'D', 'D',
            'Bm', 'F#m', 'G', 'D', 'Em', 'A', 'Gmaj7', 'Asus4']
    for bar, c in enumerate(prog):
        b0 = bar * 4
        root, tones = chord(c, 3)
        if root > midi('F#3'):
            root -= 12; tones = [t - 12 for t in tones]
        sec = bar // 8
        # ピチカート：ルートと 5度
        for k, m in enumerate((root - 12, tones[2] - 12, root, tones[2] - 12)):
            S.note('pizz', 'pizz', b0 + k, 0.8, m, 0.6 if k == 0 else 0.45)
        # ハープ：16分 2つ＋8分の 型（ひだまりの きらめき）
        arp = [tones[0] + 12, tones[1] + 12, tones[2] + 12, tones[1] + 24, tones[2] + 12, tones[1] + 12]
        pos = [0, 0.5, 1, 1.5, 2.5, 3]
        for p, m in zip(pos, arp):
            S.note('harp', 'harp', b0 + p, 1.2, m, 0.38)
        # 弦の やわらかい 和音（2つめの 区切りから）
        if sec >= 1:
            for m in tones[:3]:
                S.note('str', 'strings', b0, 3.9, m + 12, 0.32, bright=0.35, att=0.3)
        # フレームドラム（1・3拍）＋シェーカー（うら）
        S.hit('perc', 'frame', b0, 0.5); S.hit('perc', 'frame', b0 + 2, 0.35)
        for k in range(4):
            S.hit('perc', 'shaker', b0 + k + 0.5, 0.25)
    m1 = ('r/1 A4/.5 D5/.5 F#5/1.5 E5/.5 G#5/1 F#5/.5 E5/.5 D5/1 B4/1 F#5/2 '
          'E5/1 D5/.5 C#5/.5 D5/1 B4/1 G5/2 F#5/1 G#5/1 E5/3 r/1 E5/4 ')
    m2 = ('r/1 A4/.5 D5/.5 F#5/1.5 A5/.5 G#5/1 B5/.5 A5/.5 F#5/2 C#6/1 B5/1 A5/1 F#5/1 D5/1 B4/1 '
          'G5/1.5 F#5/.5 E5/1 D5/1 C#5/1 E5/1 A5/2 D5/4 r/4 ')
    m3 = ('r/1 F#5/.5 G5/.5 A5/2 F#5/1 C#5/1 E5/2 D5/1 B4/1 C#5/1 D5/3 '
          'r/1 B4/.5 C#5/.5 D5/1 G5/1 F#5/1 E5/1 C#5/1 A4/1 B5/2 A5/1 F#5/1 E5/4 ')
    S.line('fl', 'whistle', 0, m1, 0.5)
    S.line('fl', 'whistle', 32, m2, 0.55)
    S.line('ob', 'reed', 64, m3, 0.5)
    S.line('gl', 'glock', 64, 'r/3 A6/1 r/3 F#6/1 r/3 D6/1 r/3 E6/1 r/3 A6/1 r/3 B6/1 r/3 C#7/1 r/2 E6/2', 0.25)
    x = S.mix({'pizz': 0.55, 'harp': 0.7, 'str': 0.55, 'perc': 0.45, 'fl': 0.95, 'ob': 1.0, 'gl': 0.5},
              {'pizz': 0.2, 'harp': 0.35, 'str': 0.35, 'perc': 0.12, 'fl': 0.35, 'ob': 0.35, 'gl': 0.5},
              rev_time=2.4, rev_gain=0.38)
    return master(x, drive=1.2), 0.0


def evolve():
    S = Song(108, 9, tail=0.2)   # 鳴るのは 6拍（3.3 秒）。のこり 3拍は 余韻（頭に 重ならないよう 曲の 中に 入れる）
    for k in range(10):
        S.hit('timp', 'timp', k * 0.15, 0.12 + 0.5 * k / 10)
    # 3連の 前打ち（F）→ Eb → F → Bb
    for bt, d, ch in ((1.5, 0.3, ('F3', 'C4', 'F4', 'A4')), (1.83, 0.3, ('F3', 'C4', 'F4', 'A4')), (2.17, 0.3, ('F3', 'C4', 'F4', 'A4')),
                      (2.5, 0.75, ('Eb3', 'G3', 'Bb3', 'Eb4', 'G4')), (3.25, 0.75, ('F3', 'A3', 'C4', 'F4', 'A4')),
                      (4.0, 2.6, ('Bb2', 'F3', 'Bb3', 'D4', 'F4', 'Bb4'))):
        for m in ch:
            S.note('brass', 'brass', bt, d, m, 0.85 if bt < 4 else 0.95, bright=0.75)
    S.note('lowb', 'lowbrass', 2.5, 0.7, 'Eb2', 0.8); S.note('lowb', 'lowbrass', 3.25, 0.7, 'F2', 0.8); S.note('lowb', 'lowbrass', 4, 2.5, 'Bb1', 0.95)
    for k, m in enumerate(('Bb4', 'D5', 'F5', 'Bb5', 'D6', 'F6')):
        S.note('harp', 'harp', 4 + k * 0.12, 2.0, m, 0.55)
    for m in ('Bb3', 'F4', 'D5', 'Bb5'):
        S.note('str', 'strings', 4, 2.4, m, 0.6, bright=0.6, att=0.08)
    S.hit('perc', 'crash', 4, 0.9); S.hit('perc', 'timp', 4, 1.0); S.hit('perc', 'timpG', 2.5, 0.6); S.hit('perc', 'timpG', 3.25, 0.7)
    S.note('gl', 'glock', 4.2, 1.5, 'F6', 0.35); S.note('gl', 'glock', 4.35, 1.5, 'Bb6', 0.35)
    x = S.mix({'timp': 0.8, 'brass': 1.0, 'lowb': 0.8, 'harp': 0.6, 'str': 0.6, 'perc': 0.7, 'gl': 0.5},
              {'timp': 0.25, 'brass': 0.35, 'lowb': 0.2, 'harp': 0.4, 'str': 0.4, 'perc': 0.3, 'gl': 0.5},
              rev_time=2.2, rev_gain=0.38)
    n = int(0.6 * SR); x[-n:] *= np.linspace(1, 0, n) ** 2   # 終わりを フェード
    return master(x, target_peak=0.85, drive=1.3), 0.0


TRACKS = {'nest': nest, 'care': care, 'evolve': evolve}

if __name__ == '__main__':
    for name in sys.argv[1:] or TRACKS:
        t0 = time.time()
        x, intro = TRACKS[name]()
        write_wav(os.path.join(OUT, 'puchi-' + name + '.wav'), x)
        print(name, '%.3fs' % (len(x) / SR), 'rms %.3f' % np.sqrt(np.mean(x ** 2)), 'render %.1fs' % (time.time() - t0), flush=True)
