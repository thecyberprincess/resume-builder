import type { DiagnosisResult, ResumeData } from '@/types';

/**
 * DeepSeek 直连层（BYOK：用户自带 Key）
 *
 * 全部请求从浏览器直接发往 api.deepseek.com —— 官方接口已开启 CORS，
 * 因此本项目不需要任何自建后端。Key 只存在用户自己的浏览器 localStorage 里。
 */

const CHAT_URL = 'https://api.deepseek.com/chat/completions';
const MODELS_URL = 'https://api.deepseek.com/models';

export class AIError extends Error {
  /** HTTP 状态码；0 表示网络层失败 */
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = 'AIError';
    this.status = status;
  }
}

function describeStatus(status: number): string {
  switch (status) {
    case 401:
    case 403:
      return 'API Key 无效，请重新填写';
    case 402:
      return 'DeepSeek 账户余额不足，请先充值';
    case 429:
      return '请求过于频繁，请稍后再试';
    case 500:
    case 502:
    case 503:
      return 'DeepSeek 服务暂时不可用，请稍后再试';
    default:
      return `调用 DeepSeek 失败（${status}）`;
  }
}

interface CallOptions {
  apiKey: string;
  system: string;
  user: string;
  temperature?: number;
  json?: boolean;
}

async function callDeepSeek({
  apiKey,
  system,
  user,
  temperature = 0.2,
  json = false,
}: CallOptions): Promise<string> {
  if (!apiKey || !apiKey.trim()) {
    throw new AIError('还没有配置 DeepSeek API Key', 401);
  }

  let res: Response;
  try {
    res = await fetch(CHAT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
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
  } catch {
    throw new AIError('无法连接 DeepSeek，请检查网络或代理设置', 0);
  }

  const data = (await res.json().catch(() => ({}))) as {
    error?: { message?: string };
    choices?: { message?: { content?: string } }[];
  };

  if (!res.ok) {
    throw new AIError(data?.error?.message || describeStatus(res.status), res.status);
  }

  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new AIError('DeepSeek 没有返回内容', res.status);
  return content.trim();
}

function extractJson(text: string): Record<string, unknown> {
  let s = text.trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start >= 0 && end > start) s = s.slice(start, end + 1);
  return JSON.parse(s) as Record<string, unknown>;
}

/** 证件照体积大且对模型无用，发请求前剔除；翻译后把 id / include / 照片原样还原 */
function stripAvatar(data: ResumeData): ResumeData {
  return {
    ...data,
    personal: { ...data.personal, avatarUrl: '' },
  };
}

function restoreMeta(translated: ResumeData, source: ResumeData): ResumeData {
  const fixList = <T extends { id: string; include?: boolean }>(list: unknown, src: T[]): T[] => {
    const arr = Array.isArray(list) ? (list as T[]) : [];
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
  const t = translated as ResumeData;
  return {
    personal: { ...t.personal, avatarUrl: source.personal?.avatarUrl || '' },
    highlights: fixList(t.highlights, source.highlights),
    workExperience: fixList(t.workExperience, source.workExperience),
    projects: fixList(t.projects, source.projects),
    education: fixList(t.education, source.education),
    skills: fixList(t.skills, source.skills),
  };
}

/** 用 /models 轻量校验 Key 是否可用（不消耗 token） */
export async function verifyApiKey(apiKey: string): Promise<void> {
  if (!apiKey || !apiKey.trim()) throw new AIError('请先填写 API Key', 401);
  let res: Response;
  try {
    res = await fetch(MODELS_URL, {
      headers: { Authorization: `Bearer ${apiKey.trim()}` },
    });
  } catch {
    throw new AIError('无法连接 DeepSeek，请检查网络或代理设置', 0);
  }
  if (res.status === 401 || res.status === 403) {
    throw new AIError('这个 Key 无效，请到 platform.deepseek.com 重新复制', 401);
  }
  if (!res.ok) throw new AIError(describeStatus(res.status), res.status);
}

/* ============================================================
 * 1. AI 翻译：中文简历 → 符合欧美规范的英文简历
 * ============================================================ */
export async function translateResume(apiKey: string, zhData: ResumeData): Promise<ResumeData> {
  const content = await callDeepSeek({
    apiKey,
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
  return restoreMeta(extractJson(content) as unknown as ResumeData, zhData);
}

/* ============================================================
 * 2. JD 匹配个人简介
 * ============================================================ */
export async function optimizeSummary(args: {
  apiKey: string;
  jdText: string;
  currentData: ResumeData;
}): Promise<{ newSummary: string }> {
  const newSummary = await callDeepSeek({
    apiKey: args.apiKey,
    system:
      '你是一位资深职业规划师。请分析目标岗位 JD，结合候选人的真实背景，撰写一段高度匹配该岗位的个人简介（Summary）。只输出简介正文（150-250 字），不要任何说明、前缀或 JSON。',
    user: `【目标岗位 JD】\n${args.jdText}\n\n【候选人背景】\n${JSON.stringify(
      stripAvatar(args.currentData)
    )}`,
    temperature: 0.35,
  });
  return { newSummary: newSummary.replace(/^["「]|["」]$/g, '').trim() };
}

/* ============================================================
 * 3. 单段经历润色（STAR + 量化）
 * ============================================================ */
export async function polishText(args: {
  apiKey: string;
  text: string;
  section: 'work' | 'project';
  title: string;
  jd?: string;
  lang: 'zh' | 'en';
}): Promise<{ polished: string }> {
  if (!args.text || !args.text.trim()) throw new AIError('没有可润色的内容', 400);
  const isEn = args.lang === 'en';

  const polished = await callDeepSeek({
    apiKey: args.apiKey,
    system: `你是一位${isEn ? '欧美外企' : '互联网大厂'}资深简历顾问。请润色候选人的「${
      args.section === 'work' ? '工作经历' : '项目经历'
    }」描述。
规则：
1. 保留原文的 bullet 数量与顺序（用「• 」开头，换行分隔），不要新增或合并条目。
2. 每条都用「动词 + 做了什么 + 量化结果」结构，把模糊表述改成可验证的数字或影响（原文没有数字时，用「提升/缩短/覆盖」等可感知结果表达，禁止编造具体数字）。
3. ${
      isEn
        ? '使用英文强动词开头，简洁有力。'
        : '中文表达精炼，去掉“负责”“协助”这类弱动词，用“主导/搭建/推动/重构”等。'
    }
4. 不添加原文不存在的事实，不改变行业与岗位。
5. 只输出润色后的正文，不要解释、不要标题、不要 JSON。`,
    user: `${args.jd ? `【目标岗位 JD】\n${args.jd}\n\n` : ''}【条目名称】${args.title}\n【原文】\n${args.text}`,
    temperature: 0.4,
  });

  return { polished: polished.trim() };
}

/* ============================================================
 * 4. 整份简历诊断
 * ============================================================ */
export async function diagnoseResume(args: {
  apiKey: string;
  data: ResumeData;
  jd?: string;
  lang: 'zh' | 'en';
}): Promise<{ result: DiagnosisResult }> {
  const content = await callDeepSeek({
    apiKey: args.apiKey,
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
4. 全部用${args.lang === 'en' ? '英文' : '中文'}输出。`,
    user: `${args.jd ? `【目标岗位 JD】\n${args.jd}\n\n` : ''}【简历数据】\n${JSON.stringify(
      stripAvatar(args.data)
    )}`,
    temperature: 0.3,
    json: true,
  });

  const parsed = extractJson(content) as {
    score?: unknown;
    verdict?: unknown;
    dimensions?: unknown;
    issues?: unknown;
    strengths?: unknown;
  };

  return {
    result: {
      score: Math.max(0, Math.min(100, Number(parsed.score) || 0)),
      verdict: (parsed.verdict as string) || '',
      dimensions: Array.isArray(parsed.dimensions) ? parsed.dimensions : [],
      issues: Array.isArray(parsed.issues) ? parsed.issues : [],
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
    } as DiagnosisResult,
  };
}
