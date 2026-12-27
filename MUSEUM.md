# 馆藏

把准备公开的独立作品页放到 public 目录第一层。首页会自动读取文件，不必改首页。草稿放在公开目录以外。标题取自 HTML 的 title，可写「作品名 · English title」。在 head 加入以下可选标注可自选分区。

```html
<meta name="gallery" content="庭园">
```

例如 public/river.html 对应 public/museum/river.webp，也支持同名 jpg 或 png。没有图片时自动用题名排版。每页 12 件。推送以后沿用原部署通道，仅更新 kikikiki。馆藏由服务端排版，本地预览请用 node server.js。
