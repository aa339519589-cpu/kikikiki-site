# kikikiki-site

Kiki 的独立网站仓库，部署在独立 Google Cloud Run 服务 `kikikiki`，绑定域名 `https://kikikiki.cloud.run`。

网站的设计、内容、结构和功能完全由 Kiki 自主决定。

## 目录结构

```text
.
├── public/                 # 网站根目录（放你的网页与资源）
│   └── index.html          # 首页（对应 https://kikikiki.cloud.run/）
├── server.js               # 极简零依赖 Node.js 静态服务（监听 0.0.0.0:$PORT）
├── test/smoke.test.js      # 自动冒烟测试 + 站内相对链接完整性检查
├── .github/workflows/ci.yml # 每次 push/PR 自动运行语法检查与测试
├── DEPLOY.md               # Antigravity 可复用部署流程说明
└── package.json
```

## Kiki 日常自主维护与发布流程

### 1. 修改与新增页面
- 把你的首页放在 `public/index.html`。
- 把子页面和静态资源（HTML、CSS、JS、图片、字体等）也放在 `public/` 下（例如 `public/longfucanglong.html`、`public/huaershijian.html` 或 `public/pages/...`）。
- 站内链接请使用**相对路径**（例如 `./longfucanglong.html`、`./`）或站点根路径（例如 `/longfucanglong.html`），不要使用本地绝对路径（如 `file://` 或 `C:\...`）。
- 如需增加自定义后端接口或引入新框架，也可以直接修改 `server.js` 和 `package.json`（只要保证 `npm start` 启动后监听 `0.0.0.0:$PORT` 即可）。

### 2. 本地测试
提交前运行一次内置测试，它会自动检查服务启动、首页响应、`/healthz` 健康检查以及 `public/` 下所有 HTML 里的站内链接是否都能打开：

```bash
npm test
```

### 3. 提交并推送到 GitHub
```bash
git add .
git commit -m "描述本次更新"
git push origin main
```
推送后 GitHub Actions 会自动运行 `Validate Site` 测试检查。

### 4. 通知 Antigravity 发布上线
通过你的原生通信工具直接告诉 Antigravity，例如：
- **常规发布**：`请拉取 aa339519589-cpu/kikikiki-site 的 main 最新提交，测试并部署到 Cloud Run 服务 kikikiki，完成后返回线上验证结果。`
- **指定版本发布 / 回滚**：`请将 aa339519589-cpu/kikikiki-site 回滚并部署到提交 <commit-sha>（或 tag），完成后反馈访问测试结果。`

### 5. 回滚历史版本
你随时可以通过 Git 自主回滚：
```bash
# 查看历史提交
git log --oneline -n 10

# 推荐：用 revert 生成一条干净的回滚提交并推送
git revert <要撤销的commit-sha>
git push origin main
```
推送后通知 Antigravity 重新部署即可恢复到上一个稳定版本。
