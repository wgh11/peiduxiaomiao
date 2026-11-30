# 午夜失物招领处 · EP01《找不到的星期天》

1080×1920 / 30fps / 48s 的无旁白程序化动画短片。全部画面由 Canvas 绘制，无图片/视频生成模型。

## 目录
- `src/core.js` —— 画布、颜色、缓动、噪点、暗角等基础工具
- `src/figures.js` —— 火柴人（成人/儿童/店长）、日历、怀表、账本、消息卡、云
- `src/scenes.js` —— 9 个分镜
- `src/frame.js` —— 时间轴、字幕层、转场与调色
- `render.js` —— 渲染入口（静帧 / 视频 / 封面）
- `render.sh` —— 一键渲染 + ffmpeg 合成 + 响度校验
- `make_score.py` —— 配乐生成（numpy，48s，-17 LUFS）
- `score.wav` —— 已生成的配乐
- `out/` —— 成片与封面

## 环境（仅本机需要，压缩包里不含）
- Node.js 18+，依赖 `canvas`（npm i canvas）
- ffmpeg（含 ffprobe）
- Python 3 + numpy（仅在重新生成配乐时需要）

## 重新渲染
```bash
cd ep01_film
export NODE_PATH=/path/to/node_modules   # 指向装好 canvas 的目录
node render.js still 24.6 out/frame.png  # 单帧预览
./render.sh video                        # 渲染 1440 帧并无损合成音轨
node render.js cover out/cover.png       # 封面
python3 make_score.py                    # 重新生成 score.wav
```

## 时间轴（秒）
0.0 日历被指针吞噬 / 3.2 循环工作 / 8.2 午夜街道 / 13.0 店内找表 /
18.6 怀表打开转太阳 / 24.6 童年草地 / 34.0 拒收钱 / 40.0 星期天归还 / 45.0 账本盖章
