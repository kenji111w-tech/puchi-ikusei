# 音楽（オリジナル曲）の作り方

> **いまの BGM は FM 音源**（`js/fm-songs.js` の 曲を `js/kyu-fm.js` で 書き出して ループ。見本は `python3 tools/fm/render_preview.py`）。m4a の 曲は 消した。このフォルダは 前の m4a の 作り方の 記録。

竜の巣の曲は このフォルダの Python で 作曲・合成した オリジナル（サンプル音源・既存曲の素材なし）。
synth.py・tracks.py は KYUPPO WORKS 共通（/home/claude/ui-refresh/audio-src/ の 写し）。

```
pip install numpy scipy
python3 puchi_tracks.py nest care evolve      # out/puchi-*.wav
ffmpeg -i out/puchi-nest.wav -ac 1 -c:a aac -b:a 56k -movflags +faststart ../../audio/nest.m4a   # care・evolve も 同じ
```

- care ＝「巣の ひだまり」D 92BPM 24小節（62.6 秒）：ハープ・ピチカート・笛・弦・フレームドラム。昼の 巣と 今日の試練
- nest ＝「竜の 眠る 洞窟」Am 66BPM 16小節（58.2 秒）：パッド・ハープ・チェレスタ・遠い 合唱。夜（20〜6時）の 巣
- evolve ＝ 進化の ファンファーレ（Bb・約 5 秒・ループしない）：ティンパニ → 金管の 3連 → Eb・F・Bb。孵化・若竜・成竜
- 再生は js/kyu-music.js（m4a の elst を読んで AAC の 先頭の 余白を除き、切れ目なく ループ）。ファンファーレは js/sound.js が 1回だけ 鳴らす（その間 BGM を 小さく）
