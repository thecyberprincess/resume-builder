# 简历工坊 · Resume Builder

一个**完全本地运行**的简历工作台：左侧是素材库，右侧是 A4 实时预览。所有经历只填一次，按岗位勾选组合成不同投递方案；再接上大模型做 AI 翻译、JD 匹配、单条润色和整份诊断，最后一键导出 PDF。

数据只保存在你自己的浏览器里，后端只在本机跑，除 AI 请求外不联外网。

> 示例数据均为虚构内容，替换成你自己的即可。

## 功能

- **素材库 + 投递方案**：每条经历、项目、技能都有「写入简历 / 仅存素材库」开关。隐藏不等于删除，投运营岗和投产品岗可以各存一套勾选方案，一秒切换。
- **A4 实时预览**：右侧预览就是最终成品，左侧任何编辑控件都不会出现在导出结果里。
- **中英双语简历**：同一套素材分别维护中文版与英文版。
- **AI 能力（需自备 DeepSeek Key）**
  - AI 翻译：中文简历一键转成符合欧美招聘习惯的英文简历
  - JD 匹配简介：粘贴岗位 JD，生成贴合该岗位的个人简介
  - 单条润色：对某段经历做 STAR 结构化改写，先预览、确认后再采用，不覆盖原文
  - AI 诊断：给出总分、6 个维度评分与可执行的修改建议
- **导出**：后端调用本机 Chrome/Edge 无头模式生成 PDF；也可导出 JSON 备份，换电脑后导入。
- **证件照 OCR**：自动识别图片里的个人信息填充表单（tesseract.js，纯前端运行）。
- **激活码计次**：AI 调用按次扣减额度，额度记录在本地 `server/passcodes.json`，可自行增删。

## 快速开始

需要 Node.js 18+（推荐 20+），以及本机安装 Chrome 或 Edge（仅导出 PDF 需要）。

```bash
# 1. 安装依赖
npm install
cd server && npm install && cd ..

# 2. 配置后端环境变量
#   Windows:  copy server\.env.example server\.env
#   macOS/Linux:  cp server/.env.example server/.env
#   然后编辑 server/.env，填入你自己的 DEEPSEEK_API_KEY

# 3. 启动后端（终端 A）
cd server
npm start

# 4. 启动前端（终端 B，回到项目根目录）
npm run dev
```

打开 <http://localhost:5173>。

后端首次启动会自动生成 `server/passcodes.json`，并在终端打印可用激活码（默认 `test001`，100 次）。在页面里点「输入激活码」填入即可使用 AI 功能。

没有配置 `DEEPSEEK_API_KEY` 时，编辑、素材库、方案切换、JSON 备份、PDF 导出都可正常使用，只有 AI 接口会返回明确错误。

## 配置项

| 变量 | 位置 | 说明 |
| --- | --- | --- |
| `DEEPSEEK_API_KEY` | `server/.env` | **必填**，你自己的 DeepSeek Key |
| `PORT` | `server/.env` | 后端端口，默认 `3001` |
| `RESUME_SAVE_DIR` | `server/.env` | PDF/JSON 导出目录，默认 `server/exports` |
| `CHROME_PATH` | `server/.env` | Chrome/Edge 路径，默认自动探测 |
| `VITE_API_BASE` | 根目录 `.env.local` | 前端请求的后端地址，默认 `http://localhost:3001` |

## 目录结构

```
.
├─ src/                 前端（React + TypeScript + Tailwind）
│  ├─ App.tsx           主界面：素材库、预览、方案、导出
│  ├─ components/       表单、激活码弹窗、AI 诊断弹窗等
│  ├─ templates/        简历模板
│  ├─ utils/            storage（localStorage）、api（后端请求）、resume（排版计算）
│  └─ defaultData.ts    初始示例数据（虚构，可自行替换）
└─ server/              本地后端（Express）
   ├─ server.mjs        4 个 AI 接口 + 激活码计次 + PDF/JSON 导出
   └─ .env.example      环境变量模板（复制为 .env 使用）
```

## 数据与隐私

- 简历内容、投递方案、激活码都存在浏览器 `localStorage`，不上传服务器。
- 只有点击 AI 功能时，当前简历内容才会作为请求体发给 DeepSeek API。
- 证件照只在本地参与排版与 OCR，不作任何上传（AI 翻译请求前会主动剔除 `avatarUrl`）。
- 换电脑或清缓存前，用「数据 → 导出备份（JSON）」留存；新环境用「导入备份」恢复。

## 安全说明

**不要把 `.env` 提交进仓库。** 仓库里的 `.gitignore` 已忽略 `.env`、`.env.*`、`server/passcodes.json` 与 `server/exports/`，提交前仍建议用 `git status` 复核一次。

如果曾经把 Key 写进源码、截图或历史提交，请立即到 <https://platform.deepseek.com> 吊销并重新生成 —— 只要文件进过 Git 历史，删掉当前文件也不算安全。

## 常见问题

**Q：AI 功能报「连接不上本地后端」？**
后端没启动，或端口不是 3001。确认 `server` 目录下 `npm start` 正在运行，必要时同步修改 `VITE_API_BASE`。

**Q：导出 PDF 报「未找到本机 Chrome/Edge」？**
安装 Chrome/Edge，或在 `server/.env` 里设置 `CHROME_PATH` 指向浏览器可执行文件。

**Q：页面打开是空白/旧数据？**
清掉站点数据或点「数据 → 清空并恢复初始数据」。`localStorage` 带构建标记，升级后会自动重建。

## License

[MIT](./LICENSE) © 2026 thecyberprincess
