# Resume Builder · 简历工坊

**A resume workbench that runs entirely in your browser.** Build one library of experiences, save per-job "submission presets" and switch between them in one click. AI translation / polishing / diagnosis are optional and run on your own DeepSeek key. Your data never leaves your browser.

[简体中文](./README.md) · [MIT](./LICENSE) · No install · No backend

![Overview: experience library and editor on the left, live A4 preview on the right](docs/screenshots/01-overview.png)

> All data in the screenshots is fictional.

## Why another resume tool

Most online resume builders solve *layout*. The real time sink is **rewriting the same experience for every different job posting**. This tool splits the problem in two layers:

- **Library** — every experience, project, skill and highlight is maintained once. Each entry has a "show in resume / library only" toggle.
- **Submission presets** — save a set of toggles as a preset (e.g. "Product Ops", "Data Ops") and switch back and forth instantly.

Plus three ground rules: **data never leaves the browser**, **no server to deploy**, and **AI is optional and billed to your own key**.

## Features

### Library + submission presets

The toggle on each entry controls whether it appears in *this* resume. Hidden is not deleted — the content stays in the library. Switching jobs means switching presets, not re-typing.

<img src="docs/screenshots/02-library.png" width="420" alt="Library: each entry can be toggled between resume and library-only">

### Live A4 preview

The right pane is the final output, 794px wide to match A4. No button, form or AI dialog ever shows up in the result.

<img src="docs/screenshots/03-resume.png" width="560" alt="A4 resume output with a dark header, section titles and bullet lists">

### AI features (optional, bring your own DeepSeek key)

| Feature | What it does |
|---|---|
| AI translation | Converts a Chinese resume into one that reads naturally to Western recruiters; strips photo and other sensitive fields |
| JD-matched summary | Paste a job description and get a summary written for that role |
| Single-entry polishing | STAR-style rewrite of one experience — **preview first, only applied when you click "Use"** |
| AI diagnosis | Overall score, six-dimension breakdown and actionable fixes, judged only on entries shown in the resume |

<img src="docs/screenshots/04-ai-diagnosis.png" width="720" alt="AI diagnosis: score 86, six dimensions and a list of issues">

### Also

- **Bilingual** — keep a Chinese and an English version of the same material
- **PDF export** — via your browser's print dialog (`Ctrl/Cmd + P`), matching the A4 preview
- **JSON backup** — export before switching machines or clearing site data, import to restore
- **ID photo OCR** — fills the form from a photo, fully client-side (tesseract.js)

## Getting started

### Use it online

Open <https://thecyberprincess.github.io/resume-builder/>. No Node, no server, nothing to install.

To enable AI, click **"No API key"** in the top-right and paste your own
[DeepSeek API key](https://platform.deepseek.com/api_keys).
The key is stored in your browser's `localStorage`; requests go straight from the browser to `api.deepseek.com` and never touch a third-party server.

Everything except AI works without a key: editing, the library, presets, PDF printing and JSON backup.

### Run locally

Node.js 18+ (20+ recommended):

```bash
npm install
npm run dev
```

Open <http://localhost:5173>. Production build:

```bash
npm run build      # output in dist/
npm run preview    # preview the build locally
```

> The build uses `/resume-builder/` as its base path to match a GitHub Pages project site.
> Change `base` in `vite.config.ts` if you deploy to a custom domain or the site root.

## Project layout

```
.
├─ src/                 React + TypeScript + Tailwind frontend
│  ├─ App.tsx           Main UI: library, preview, presets, export
│  ├─ components/       Forms, API-key dialog, AI diagnosis dialog, toasts
│  ├─ templates/        Resume templates
│  ├─ utils/
│  │  ├─ ai.ts          DeepSeek client (BYOK, four AI requests)
│  │  ├─ storage.ts     localStorage persistence, import/export
│  │  └─ resume.ts      Layout math, preset selection
│  └─ defaultData.ts    Sample data (fictional, replace freely)
├─ docs/screenshots/    README images
├─ server/              OPTIONAL legacy backend; the static build does not use it
└─ .github/workflows/   CI and GitHub Pages deployment
```

## Data and privacy

- Resume content, presets and the API key live in `localStorage` and are never uploaded
- AI requests go from your browser to `api.deepseek.com`, authenticated with your own key
- The ID photo is only used locally for layout and OCR (it is stripped before any AI request)
- Export a JSON backup before switching machines or clearing site data

## Security

Your API key stays in your browser. It is never committed, and never sent anywhere except DeepSeek.

Note that `localStorage` is readable by same-origin JavaScript, so **avoid entering your key on a shared computer**. If you suspect a leak, revoke it at <https://platform.deepseek.com/api_keys> and generate a new one.

## FAQ

**"API key is invalid"?** Check the key still exists and the account has balance, then re-enter it.

**"Cannot reach DeepSeek"?** Usually a network or proxy issue — the browser must be able to reach `api.deepseek.com`.

**PDF looks wrong?** In the print dialog set paper to A4, margins to default, and enable background graphics.

**Blank page or stale data?** Use "Data → Reset to sample data". Saved data carries a build token and is rebuilt after upgrades.

## License

[MIT](./LICENSE) © 2026 thecyberprincess
