# 估值知识库 · Valuation Knowledge Base

债券与利率衍生品估值方法学知识库。纯静态站点，无需构建，直接由 GitHub Pages 托管。

## 内容结构

```
总纲      Overview
   ├─ 估值来源与优先级    Valuation Source Priority
   └─ 验证台账            Verification Ledger
曲线构建  Curve Construction
   ├─ 债券曲线拔靴        Bond Bootstrapping
   └─ IRS 曲线拔靴        IRS Bootstrapping
债券      Bond
   ├─ 固息债              Fixed-Rate Bond
   ├─ 浮息债              Floating-Rate Bond
   └─ 含权债              Callable Bond
利率互换  Interest Rate Swap
   └─ IRS 估值与 DV01     IRS Valuation
债券远期  Bond Forward
   └─ 债券远期估值        Forward Valuation
套期      Hedge Accounting
   └─ 套期估值与信用点差剥离  Hedge Valuation
```

## 技术说明

- 纯 HTML / CSS / JavaScript，无构建步骤
- Markdown 由 `marked` 渲染，公式由 `KaTeX` 渲染（均为本地依赖，不依赖外网 CDN）
- 内容以 Markdown 存放在 `content/`，由 `assets/catalog.js` 驱动目录
- 全站离线可用，内网环境亦可部署

## 如何新增一个品种

三步，无需改动任何逻辑代码：

1. 在 `content/` 下新建目录与 Markdown 文件，例如 `content/repo/repo-valuation.md`
2. 在 `assets/catalog.js` 的 `CATALOG` 数组里追加一项：

```js
{
  id: 'repo',
  title: '回购',
  en: 'Repo',
  icon: 'swap',
  items: [
    {
      slug: 'repo/repo-valuation',
      title: '质押式回购估值',
      sub: 'Pledged Repo',
      desc: '一句话说明',
      tags: ['回购', 'DV01']
    }
  ]
}
```

3. 提交推送即可，侧栏与路由会自动生成。

## AI 答疑配置

页面右上角「AI 答疑」→ 齿轮图标，支持两种接入方式：

| 方式 | 说明 | 适用 |
|---|---|---|
| 直连 | 填 DashScope API Key，浏览器直接请求 | 自用、临时演示 |
| 代理 | 填自建代理地址，Key 保存在服务端 | 对外分享（推荐） |

配置仅保存在浏览器 `localStorage`，不上传任何服务器。

**关于直连的 CORS**：DashScope 接口通常不允许浏览器跨域直连，若直连报错请改用代理方式。
代理只需接收 `POST { messages, model }` 并原样返回 OpenAI 兼容格式的响应。

## 本地预览

```bash
python -m http.server 8765
# 打开 http://127.0.0.1:8765/
```

## 部署到 GitHub Pages

1. 新建仓库（Public，**不要**勾选 Initialize with README）
2. 推送本目录全部文件到 `main` 分支
3. 仓库 Settings → Pages → Source 选 `Deploy from a branch` → 分支 `main`、目录 `/ (root)` → Save
4. 约 1 分钟后访问 `https://<用户名>.github.io/<仓库名>/`

> ⚠️ **公开性提醒**：Public 仓库意味着页面内容对互联网公开、可被搜索引擎索引。
> 本知识库若含机构名称、内部系统名、真实券码等信息，公开前请先做脱敏处理，
> 或改用私有部署（内部服务器 / 需鉴权的静态托管）。

## 目录

```
.
├── index.html
├── assets/
│   ├── style.css
│   ├── app.js
│   ├── catalog.js          # 目录配置（新增品种改这里）
│   └── vendor/             # marked / KaTeX 本地依赖
├── content/                # 知识库正文（Markdown）
└── .nojekyll               # 关闭 Jekyll，保证 assets 正常访问
```
