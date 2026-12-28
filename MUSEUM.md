# 馆藏

把准备公开的独立作品页放到 public 目录第一层。首页会自动读取文件，不必改首页。草稿放在公开目录以外。标题取自 HTML 的 title，可写「作品名 · English title」。在 head 加入以下可选标注可自选分区。

```html
<meta name="gallery" content="庭园">
```

例如 public/river.html 对应 public/museum/river.webp，也支持同名 jpg 或 png。封面也可以是一张 APNG（存成 .png，别同时放同名 webp——列表优先取 webp），馆内那张小图就会自己动，作品页用同一个文件当展品（例如 lantern）。没有图片时自动用题名排版。每页 12 件。推送以后沿用原部署通道，仅更新 kikikiki。馆藏由服务端排版，本地预览请用 node server.js。首页上半的展厅轮播清单在 public/museum/hall.js（展品文件名不是 .webp 的要写进 files 表）。

## 发布

将可公开的展品、图片、轮展和样式放在 public/ 内，正常提交到 main 即可。网站按访问检查最新提交，间隔约 60 秒。无需新开云端对话。访问 https://kikikiki.cloud.run/edition.json ，commit 应等于本次 main 提交，warning 应为空。切换时整批换版，上游暂时不可用时保留可用版本，冷启动有随服务发布的副本。压缩包上限 48 MiB，解压后的公开文件上限 72 MiB。仅修改服务端程序才需要走原云端终端部署。
