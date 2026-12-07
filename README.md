# 简历工坊 · Resume Builder

**纯浏览器运行的简历工作台**：素材库一次填完，按岗位一键切换投递方案；AI 翻译 / 润色 / 诊断接自己的 DeepSeek Key，可选；数据只存在你自己的浏览器里。

[English](./README.en.md) · [MIT](./LICENSE) · 无需安装 · 无需后端

![界面总览：左侧素材库与编辑区，右侧 A4 实时预览](docs/screenshots/01-overview.png)

> 截图中的数据均为虚构示例。

## 为什么又做一个简历工具

大部分在线简历工具解决的是"排版"，但真正耗时间的是**同一段经历要为不同岗位反复改写**。这个工具把这件事拆成两层：

- **素材库**：所有经历、项目、技能、优势只维护一份，每条都有「写入简历 / 仅存素材库」开关
- **投递方案**：把某次勾选存成一个方案（例如「产品运营」「数据运营」），下次投同类岗位一键切换，勾选自动恢复

再叠加三个前提：**数据不出浏览器**、**不需要自建服务器**、**AI 只是可选项且用的是你自己的 Key**。

## 核心功能

### 素材库 + 投递方案

每条经历的开关控制"这份简历里显不显示"，隐藏不等于删除，内容始终保留在素材库。换岗位时切换方案即可，不用重新填。

<img src="docs/screenshots/02-library.png" width="420" alt="素材库：每条经历可切换写入简历或仅存素材库">

### A4 实时预览

右侧预览就是最终成品，宽 794px 对应 A4 纸宽；左侧任何按钮、表单、AI 弹窗都不会出现在导出结果里。

<img src="docs/screenshots/03-resume.png" width="560" alt="A4 简历成品：深色顶栏、分区标题与项目符号列表">

### AI 能力（可选，用你自己的 DeepSeek Key）

| 功能 | 说明 |
|---|---|
| AI 翻译 | 中文简历一键转成符合欧美招聘习惯的英文简历，自动剔除照片等敏感字段 |
| JD 匹配简介 | 粘贴岗位 JD，生成贴合该岗位的个人简介 |
| 单条润色 | 对某段经历做 STAR 结构化改写，**先预览，点「采用」才写回**，不覆盖原文 |
| AI 诊断 | 总分 + 六维评分 + 可执行的修改建议，只评估"写入简历"的条目 |

<img src="docs/screenshots/04-ai-diagnosis.png" width="720" alt="AI 诊断结果：86 分、六维评分与待改问题列表">

### 其他

- **中英双语**：同一套素材分别维护中文版与英文版
- **导出 PDF**：直接用浏览器打印（`Ctrl/Cmd + P`），A4 版式与预览一致
- **导出 JSON 备份**：换电脑或清缓存前存一份，新环境导入恢复
- **证件照 OCR**：纯前端识别图片里的信息填表（tesseract.js）

## 快速开始

### 在线使用

打开 <https://thecyberprincess.github.io/resume-builder/> 即可，不需要安装 Node，也不需要启动任何服务。

想用 AI：点右上角 **「未配置 Key」**，填入自己的 [DeepSeek API Key](https://platform.deepseek.com/api_keys)。
Key 只保存在你这台浏览器的 `localStorage` 里，请求由浏览器直接发往 `api.deepseek.com`，不经过任何第三方服务器。

不填 Key 也能用：编辑、素材库、方案切换、PDF 打印、JSON 备份全部正常。

### 本地开发

需要 Node.js 18+（推荐 20+）：

```bash
npm install
npm run dev
```

打开 <http://localhost:5173>。生产构建：

```bash
npm run build      # 产物在 dist/
npm run preview    # 本地预览构建结果
```

> 构建时的资源路径前缀是 `/resume-builder/`（对应 GitHub Pages 的项目站点），
> 如果你想部署到自定义域名或根路径，改 `vite.config.ts` 里的 `base` 即可。

## 目录结构

```
.
├─ src/                 前端（React + TypeScript + Tailwind）
│  ├─ App.tsx           主界面：素材库、预览、方案、导出
│  ├─ components/       表单、API Key 弹窗、AI 诊断弹窗、Toast
│  ├─ templates/        简历模板
│  ├─ utils/
│  │  ├─ ai.ts          DeepSeek 直连层（BYOK，四类 AI 请求）
│  │  ├─ storage.ts     localStorage 读写、导入导出
│  │  └─ resume.ts      排版计算、方案勾选
│  └─ defaultData.ts    初始示例数据（虚构，可自行替换）
├─ docs/screenshots/    README 截图
├─ server/              【可选】本地后端，仅旧版全栈模式需要，静态版不依赖
└─ .github/workflows/   CI 与 GitHub Pages 部署
```

## 数据与隐私

- 简历内容、投递方案、API Key 都存在浏览器 `localStorage`，不上传服务器
- AI 请求由你的浏览器直接发往 `api.deepseek.com`，请求头里带的是你自己的 Key
- 证件照只在本地参与排版与 OCR，不作上传（AI 翻译前会主动剔除 `avatarUrl`）
- 换电脑或清缓存前，用「数据 → 导出备份（JSON）」留存，新环境「导入备份」恢复

## 安全

**API Key 只存在你自己的浏览器里。** 它不会被写入仓库、不会发给除 DeepSeek 之外的任何服务器。

但要注意：`localStorage` 对同源的 JavaScript 是可读的，所以**不要在公共电脑上填自己的 Key**。
如果怀疑泄露，去 <https://platform.deepseek.com/api_keys> 吊销并重新生成即可。

## 常见问题

**AI 提示「API Key 无效」？** 到 DeepSeek 控制台确认 Key 没被删除、账户还有余额，然后重新填写一次。

**AI 提示「无法连接 DeepSeek」？** 多半是网络或代理问题，浏览器需要能访问 `api.deepseek.com`。

**导出 PDF 出来的版式不对？** 打印时把「纸张」选 A4、「边距」选默认、「背景图形」勾上，版式才和预览一致。

**页面空白 / 还是旧数据？** 点「数据 → 清空并恢复初始数据」。`localStorage` 带构建标记，升级后会自动重建。

## License

[MIT](./LICENSE) © 2026 thecyberprincess
