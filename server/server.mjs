import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fetch from 'node-fetch';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

dotenv.config();

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORE_PATH = path.join(__dirname, 'passcodes.json');
const DEEPSEEK_URL = 'https://api.deepseek.com/v1/chat/completions';

// 导出目录：可用环境变量 RESUME_SAVE_DIR 指定，默认落在 server/exports
const SAVE_DIR = process.env.RESUME_SAVE_DIR
  ? path.resolve(process.env.RESUME_SAVE_DIR)
  : path.join(__dirname, 'exports');

/** 自动探测本机 Chrome / Edge，找不到时可用环境变量 CHROME_PATH 手动指定 */
function detectBrowser() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidates =
    process.platform === 'win32'
      ? [
          'C:/Program Files/Google/Chrome/Application/chrome.exe',
          'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
          'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
          'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
        ]
      : process.platform === 'darwin'
        ? [
            '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
            '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
          ]
        : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  return candidates.find((p) => fs.existsSync(p)) || '';
}

const CHROME_PATH = detectBrowser();

function safeFileName(name, fallbackExt) {
  const base = path.basename(String(name || 'resume'));
  const cleaned = base.replace(/[\\/:*?"<>|]/g, '_').trim();
  return cleaned.toLowerCase().endsWith(fallbackExt) ? cleaned : `${cleaned}${fallbackExt}`;
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '20mb' })); // 简历里可能带 base64 证件照

app.use((req, res, next) => {
  console.log(`[请求日志] ${req.method} ${req.url}`);
  next();
});

/* ============================================================
 * 卡密存储：passcodes.json（按次扣减，可手动编辑加次数）
 * ============================================================ */
function newCode() {
  const raw = crypto.randomBytes(6).toString('hex').toUpperCase();
  return `VIP-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

function loadStore() {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const data = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
      if (Array.isArray(data.codes)) return data;
    }
  } catch (err) {
    console.error('读取 passcodes.json 失败，将重新初始化：', err.message);
  }
  const seeded = {
    codes: [
      {
        code: 'test001',
        note: '本地自用测试码（可随意修改次数）',
        total: 100,
        used: 0,
        createdAt: new Date().toISOString(),
      },
    ],
  };
  fs.writeFileSync(STORE_PATH, JSON.stringify(seeded, null, 2), 'utf8');
  return seeded;
}

let store = loadStore();

function saveStore() {
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

// 生成新激活码：node server.mjs --new-code [次数]
if (process.argv.includes('--new-code')) {
  const idx = process.argv.indexOf('--new-code');
  const total = Number(process.argv[idx + 1]) || 100;
  const code = newCode();
  store.codes.push({ code, note: '手动生成', total, used: 0, createdAt: new Date().toISOString() });
  saveStore();
  console.log(`已生成激活码：${code}（${total} 次）`);
  process.exit(0);
}

function findCode(code) {
  if (!code || typeof code !== 'string') return null;
  return store.codes.find((c) => c.code === String(code).trim()) || null;
}

const remainingOf = (rec) => Math.max(0, rec.total - rec.used);

/** 调用成功后再扣次数，避免接口报错白扣 */
function consume(rec, n = 1) {
  rec.used = Math.min(rec.total, rec.used + n);
  saveStore();
  return remainingOf(rec);
}

/** 统一校验：返回记录或直接回 403 */
function requireCode(req, res) {
  const rec = findCode(req.body?.userPasscode);
  if (!rec) {
    res.status(403).json({ error: '激活码无效，请检查后重新输入', code: 'INVALID_CODE' });
    return null;
  }
  if (remainingOf(rec) <= 0) {
    res.status(403).json({ error: '该激活码次数已用尽，请更换或补充次数', code: 'NO_QUOTA' });
    return null;
  }
  return rec;
}

app.post('/api/passcode/verify', (req, res) => {
  const rec = findCode(req.body?.code);
  if (!rec) {
    return res.status(200).json({ valid: false, remaining: 0, total: 0, used: 0 });
  }
  res.json({
    valid: true,
    remaining: remainingOf(rec),
    total: rec.total,
    used: rec.used,
    note: rec.note || '',
  });
});

/* ============================================================
 * DeepSeek 调用封装
 * ============================================================ */
async function callDeepSeek({ system, user, temperature = 0.2, json = false }) {
  if (!process.env.DEEPSEEK_API_KEY) {
    throw new Error('未配置 DEEPSEEK_API_KEY，请复制 server/.env.example 为 server/.env 并填入自己的 Key');
  }
  const response = await fetch(DEEPSEEK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      temperature,
      ...(json ? { response_format: { type: 'json_object' } } : {}),
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error('DeepSeek 接口报错详情:', data);
    throw new Error(data.error?.message || `调用 DeepSeek 失败（${response.status}）`);
  }
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('DeepSeek 未返回内容');
  return content.trim();
}

function extractJson(text) {
  let s = text.trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start >= 0 && end > start) s = s.slice(start, end + 1);
  return JSON.parse(s);
}

/** 证件照体积大且对模型无用，发请求前剔除；翻译后把 id / include / 照片原样还原 */
function stripAvatar(data) {
  return {
    ...data,
    personal: { ...data.personal, avatarUrl: '' },
  };
}

function restoreMeta(translated, source) {
  const fixList = (list, src) => {
    const arr = Array.isArray(list) ? list : [];
    const byId = new Map((src || []).map((s) => [s.id, s]));
    return arr.map((item, i) => {
      const origin = byId.get(item.id) || (src || [])[i];
      return {
        ...item,
        id: origin?.id ?? item.id ?? `x${i}`,
        include: origin?.include !== false,
      };
    });
  };
  return {
    personal: {
      ...translated.personal,
      avatarUrl: source.personal?.avatarUrl || '',
    },
    highlights: fixList(translated.highlights, source.highlights),
    workExperience: fixList(translated.workExperience, source.workExperience),
    projects: fixList(translated.projects, source.projects),
    education: fixList(translated.education, source.education),
    skills: fixList(translated.skills, source.skills),
  };
}

/* ============================================================
 * 1. AI 翻译
 * ============================================================ */
app.post('/api/translate', async (req, res) => {
  const rec = requireCode(req, res);
  if (!rec) return;

  const { zhData } = req.body;
  if (!zhData) return res.status(400).json({ error: '缺少简历数据' });

  try {
    const content = await callDeepSeek({
      system: `你是一位精通外企招聘的 HR 专家。请将输入的中文简历 JSON 转换为符合欧美规范的英文简历 JSON。
规则：
1. 严格保持 JSON 结构与字段 key 完全不变，id 原样保留，只翻译并润色文本类字段。
2. 工作与项目描述的每一条 bullet 以强动词开头（Spearheaded / Optimized / Engineered 等），尽量量化成果。
3. 忽略性别、年龄、照片等外企敏感信息（avatarUrl 留空）。
4. 只输出纯 JSON 对象，不要任何 Markdown 标记或解释。`,
      user: JSON.stringify(stripAvatar(zhData)),
      temperature: 0.2,
      json: true,
    });

    const translated = extractJson(content);
    const remaining = consume(rec);
    res.json({ ...restoreMeta(translated, zhData), remaining });
  } catch (err) {
    console.error('翻译接口异常:', err.message);
    res.status(500).json({ error: err.message || '翻译失败，请检查网络或配置' });
  }
});

/* ============================================================
 * 2. JD 匹配个人简介
 * ============================================================ */
app.post('/api/optimize-summary', async (req, res) => {
  const rec = requireCode(req, res);
  if (!rec) return;

  const { jdText, currentData } = req.body;
  if (!jdText) return res.status(400).json({ error: '请输入岗位 JD 内容' });

  try {
    const newSummary = await callDeepSeek({
      system:
        '你是一位资深职业规划师。请分析目标岗位 JD，结合候选人的真实背景，撰写一段高度匹配该岗位的个人简介（Summary）。只输出简介正文（150-250 字），不要任何说明、前缀或 JSON。',
      user: `【目标岗位 JD】\n${jdText}\n\n【候选人背景】\n${JSON.stringify(stripAvatar(currentData || {}))}`,
      temperature: 0.35,
    });

    const remaining = consume(rec);
    res.json({ newSummary: newSummary.replace(/^["「]|["」]$/g, '').trim(), remaining });
  } catch (err) {
    console.error('优化简介失败:', err.message);
    res.status(500).json({ error: err.message || '生成简介失败' });
  }
});

/* ============================================================
 * 3. 单段经历润色（STAR + 量化）
 * ============================================================ */
app.post('/api/polish', async (req, res) => {
  const rec = requireCode(req, res);
  if (!rec) return;

  const { text, section = 'work', title = '', jd = '', lang = 'zh' } = req.body;
  if (!text || !String(text).trim()) return res.status(400).json({ error: '没有可润色的内容' });

  const isEn = lang === 'en';
  try {
    const polished = await callDeepSeek({
      system: `你是一位${isEn ? '欧美外企' : '互联网大厂'}资深简历顾问。请润色候选人的「${
        section === 'work' ? '工作经历' : '项目经历'
      }」描述。
规则：
1. 保留原文的 bullet 数量与顺序（用「• 」开头，换行分隔），不要新增或合并条目。
2. 每条都用「动词 + 做了什么 + 量化结果」结构，把模糊表述改成可验证的数字或影响（原文没有数字时，用「提升/缩短/覆盖」等可感知结果表达，禁止编造具体数字）。
3. ${isEn ? '使用英文强动词开头，简洁有力。' : '中文表达精炼，去掉“负责”“协助”这类弱动词，用“主导/搭建/推动/重构”等。'}
4. 不添加原文不存在的事实，不改变行业与岗位。
5. 只输出润色后的正文，不要解释、不要标题、不要 JSON。`,
      user: `${jd ? `【目标岗位 JD】\n${jd}\n\n` : ''}【条目名称】${title}\n【原文】\n${text}`,
      temperature: 0.4,
    });

    const remaining = consume(rec);
    res.json({ polished: polished.trim(), remaining });
  } catch (err) {
    console.error('润色失败:', err.message);
    res.status(500).json({ error: err.message || '润色失败' });
  }
});

/* ============================================================
 * 4. 整份简历诊断
 * ============================================================ */
app.post('/api/diagnose', async (req, res) => {
  const rec = requireCode(req, res);
  if (!rec) return;

  const { data, jd = '', lang = 'zh' } = req.body;
  if (!data) return res.status(400).json({ error: '缺少简历数据' });

  try {
    const content = await callDeepSeek({
      system: `你是一位有 10 年经验的招聘专家兼简历顾问，服务对象是应届生与 1-3 年经验的求职者。请对这份简历做严格诊断，输出 JSON：
{
  "score": 0-100 的整数,
  "verdict": "一句话总体评价（40 字以内）",
  "dimensions": [
    {"name": "内容完整度", "score": 0-100, "comment": "一句话点评（30 字以内）"},
    {"name": "岗位匹配度", "score": 0-100, "comment": "..."},
    {"name": "成果量化", "score": 0-100, "comment": "..."},
    {"name": "表达与结构", "score": 0-100, "comment": "..."},
    {"name": "关键词覆盖", "score": 0-100, "comment": "..."},
    {"name": "篇幅与版面", "score": 0-100, "comment": "..."}
  ],
  "issues": [
    {"level": "high|medium|low", "section": "工作经历", "problem": "具体问题", "suggestion": "可直接替换的改写示例或明确动作"}
  ],
  "strengths": ["简历里已经做得好的点，最多 3 条"]
}
要求：
1. issues 给 4-7 条，按 level 从高到低排序，suggestion 必须具体可执行，能给出改写句子就给句子。
2. 没有提供 JD 时，「岗位匹配度」改为评估「求职意向清晰度」。
3. 只输出 JSON 对象，不要 Markdown。
4. 全部用${lang === 'en' ? '英文' : '中文'}输出。`,
      user: `${jd ? `【目标岗位 JD】\n${jd}\n\n` : ''}【简历数据】\n${JSON.stringify(stripAvatar(data))}`,
      temperature: 0.3,
      json: true,
    });

    const parsed = extractJson(content);
    const result = {
      score: Math.max(0, Math.min(100, Number(parsed.score) || 0)),
      verdict: parsed.verdict || '',
      dimensions: Array.isArray(parsed.dimensions) ? parsed.dimensions : [],
      issues: Array.isArray(parsed.issues) ? parsed.issues : [],
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
    };
    const remaining = consume(rec);
    res.json({ result, remaining });
  } catch (err) {
    console.error('诊断失败:', err.message);
    res.status(500).json({ error: err.message || '诊断失败' });
  }
});

/* ============================================================
 * 简历工具导出：PDF / JSON 写入 RESUME_SAVE_DIR（默认 server/exports）
 * ============================================================ */
app.post('/api/save-json', (req, res) => {
  try {
    const fileName = safeFileName(req.body?.fileName, '.json');
    fs.mkdirSync(SAVE_DIR, { recursive: true });
    const target = path.join(SAVE_DIR, fileName);
    fs.writeFileSync(target, JSON.stringify(req.body?.data ?? req.body, null, 2), 'utf8');
    res.json({ ok: true, path: target });
  } catch (err) {
    console.error('保存 JSON 失败:', err.message);
    res.status(500).json({ error: err.message || '保存 JSON 失败' });
  }
});

app.post('/api/export-pdf', async (req, res) => {
  const fileName = safeFileName(req.body?.fileName, '.pdf');
  const html = String(req.body?.html || '');
  if (!html) return res.status(400).json({ error: '缺少简历 HTML 内容' });

  fs.mkdirSync(SAVE_DIR, { recursive: true });
  const target = path.join(SAVE_DIR, fileName);
  const tmp = path.join(os.tmpdir(), `resume-${crypto.randomBytes(6).toString('hex')}.html`);

  try {
    if (!CHROME_PATH) {
      throw new Error('未找到本机 Chrome/Edge，无法导出 PDF；可设置环境变量 CHROME_PATH 指向浏览器可执行文件');
    }
    fs.writeFileSync(tmp, html, 'utf8');
    await execFileAsync(
      CHROME_PATH,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--no-pdf-header-footer',
        '--virtual-time-budget=6000',
        `--print-to-pdf=${target}`,
        `file:///${tmp.replace(/\\/g, '/')}`,
      ],
      { timeout: 30000 }
    );
    res.json({ ok: true, path: target });
  } catch (err) {
    console.error('导出 PDF 失败:', err.message);
    res.status(500).json({ error: err.message || '导出 PDF 失败' });
  } finally {
    try { fs.unlinkSync(tmp); } catch { /* 临时文件清理失败不影响主流程 */ }
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log('------------------------------------');
  console.log(
    'DeepSeek API Key：',
    process.env.DEEPSEEK_API_KEY ? '已读取' : '未读取（AI 功能不可用，请配置 server/.env）'
  );
  console.log(`后端服务已启动：http://localhost:${PORT}`);
  console.log(`PDF / JSON 导出目录：${SAVE_DIR}`);
  console.log(`浏览器（导出 PDF 用）：${CHROME_PATH || '未找到，可用 CHROME_PATH 指定'}`);
  console.log('可用激活码：');
  store.codes.forEach((c) =>
    console.log(`  ${c.code}  剩余 ${remainingOf(c)} / ${c.total} 次${c.note ? `  (${c.note})` : ''}`)
  );
  console.log(`激活码文件：${STORE_PATH}（直接改 total 即可加次数）`);
  console.log('------------------------------------');
});
