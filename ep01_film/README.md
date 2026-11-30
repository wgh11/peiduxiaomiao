# 午夜失物招领处 · EP01《找不到的星期天》

48 秒竖屏动画短片（1080×1920 / 30fps / 无旁白）。全部画面由 Node.js + canvas 程序化逐帧绘制，
配乐由 numpy 合成，无任何图片/视频生成模型参与。

## 目录

```
ep01_film/
├── src/
│   ├── core.js      基础工具：调色板、渐变、文字、噪点、暗角、雨、云
│   ├── figures.js   人物骨架（描边双通道）、日历、怀表、钱包、印章、账本
│   ├── scenes.js    九个分镜 + 街道/店内背景 + 太阳
│   └── frame.js     时间轴、硬切换场、字幕、颗粒/暗角、首尾黑场
├── render.js        静帧 / 封面 / 全片渲染（raw RGBA 管道给 ffmpeg）
├── make_score.py    48 秒配乐合成（drone / 音乐盒 / pad / 雨 / 印章 thud）
├── render.sh        score / still / cover / video 一键
└── out/             输出（成片、封面）
```

## 依赖

```bash
npm install            # @napi-rs/canvas（免系统 cairo/pango）
python3 -m pip install numpy
ffmpeg                 # 需要 libx264
```

字体：`Smiley Sans`（标题/字幕）、`Noto Serif CJK SC`（日历/账本）。

## 重新渲染

```bash
./render.sh score        # score_raw.wav -> loudnorm -> score.wav
./render.sh still 16.2   # 静帧 QA
./render.sh cover        # out/cover.png
./render.sh video        # out/ep01_missing_sunday.mp4（含 AAC 音轨）
./render.sh all          # 全套
```

## 分镜时间轴

| 时间 | 内容 |
| --- | --- |
| 0.0–3.2 | 墙上的日历，星期天那一列被黑暗吞掉 |
| 3.2–8.2 | 传送带上的循环：原地踏步、钟表飞转、周一至周六飘过 |
| 8.2–13.0 | 午夜雨街，撑伞走向亮着灯的店门 |
| 13.0–18.6 | 店内：店长打开柜台上的木箱，取出怀表 |
| 18.6–24.6 | 怀表翻开，光涌出，形变为太阳 |
| 24.6–34.0 | 童年：草坡、落日，小时候的自己与长大后的自己并肩向太阳伸手、隔空挥手 |
| 34.0–40.0 | 推钱被拒：「不要钱。」 |
| 40.0–45.0 | 日期牌飞回，星期天被补上 |
| 45.0–48.0 | 账本登记 001 / 星期天 / 10月4日，盖章「已归还」 |

## 字幕

| 时间 | 文案 |
| --- | --- |
| 0.55–3.05 | 我弄丢了星期天。 |
| 3.95–7.45 | 自从上班以后。 |
| 26.5–31.6 | 小时候，星期天只属于我。 |
| 36.7–39.4 | 不要钱。 |
| 42.3–45.0 | 下一个星期天，留给自己。 |

字幕字号 60–82px，位于 y≈1520–1610，避开抖音底部 UI。

## 音频

- 48.000s / 44.1kHz 立体声 / AAC 192k
- 标准化：`loudnorm=I=-17:TP=-2.5:LRA=11`，实测约 -17.9 LUFS
