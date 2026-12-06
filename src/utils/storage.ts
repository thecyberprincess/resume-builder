import type { ResumeData, ResumePreset, WorkspaceData } from '@/types';
import { defaultResumeData } from '@/defaultData';

const STORAGE_KEY = 'resume-workspace-v1';
const BUILD_TOKEN = 'build-v1';

type RawData = Partial<ResumeData> | undefined;

/** 把读到的数据补齐成完整结构，缺失的字段回退到默认值 */
function normalizeData(raw: RawData): ResumeData {
  const base = defaultResumeData;
  const d: RawData = raw ?? {};
  return {
    personal: { ...base.personal, ...(d.personal ?? {}) },
    highlights: Array.isArray(d.highlights) ? d.highlights : base.highlights,
    workExperience: Array.isArray(d.workExperience) ? d.workExperience : base.workExperience,
    projects: Array.isArray(d.projects) ? d.projects : base.projects,
    education: Array.isArray(d.education) ? d.education : base.education,
    skills: Array.isArray(d.skills) ? d.skills : base.skills,
  };
}

/** 默认投递方案：演示「素材库 + 方案切换」的用法 */
function createDefaultPresets(): ResumePreset[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'preset-product-ops',
      name: '产品运营',
      createdAt: now,
      selection: {
        highlights: ['h1'],
        work: ['w1', 'w2'],
        projects: ['p1', 'p2'],
        education: ['e1'],
        skills: ['s1', 's2', 's3'],
      },
    },
    {
      id: 'preset-data-ops',
      name: '数据运营',
      createdAt: now,
      selection: {
        highlights: ['h2'],
        work: ['w1', 'w2'],
        projects: ['p2'],
        education: ['e1'],
        skills: ['s1', 's3'],
      },
    },
  ];
}

export function createEmptyWorkspace(): WorkspaceData {
  const zh = JSON.parse(JSON.stringify(defaultResumeData)) as ResumeData;
  const en = JSON.parse(JSON.stringify(defaultResumeData)) as ResumeData;
  const presets = createDefaultPresets();
  return {
    version: 1,
    buildToken: BUILD_TOKEN,
    zh,
    en,
    presets,
    activePresetId: presets[0].id,
    passcode: '',
  };
}

export function loadWorkspace(): WorkspaceData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // 数据不是当前构建写出的（多为旧标签页热更新后回写），丢弃并重建
    if (parsed.buildToken !== BUILD_TOKEN) return null;
    const presets = Array.isArray(parsed.presets) ? (parsed.presets as ResumePreset[]) : [];
    const list = presets.length > 0 ? presets : createDefaultPresets();
    return {
      version: 1,
      buildToken: BUILD_TOKEN,
      zh: normalizeData(parsed.zh),
      en: normalizeData(parsed.en),
      presets: list,
      activePresetId:
        typeof parsed.activePresetId === 'string' &&
        list.some((p) => p.id === parsed.activePresetId)
          ? parsed.activePresetId
          : list[0].id,
      passcode: typeof parsed.passcode === 'string' ? parsed.passcode : '',
    };
  } catch (err) {
    console.warn('读取本地简历数据失败，已回退到默认数据', err);
    return null;
  }
}

export function saveWorkspace(ws: WorkspaceData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...ws, buildToken: BUILD_TOKEN }));
  } catch (err) {
    console.warn('保存本地简历数据失败（可能是照片过大超出存储上限）', err);
  }
}

export function clearWorkspace(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.warn(err);
  }
}

export function downloadJson(ws: WorkspaceData): void {
  const name = (ws.zh.personal.fullName || '我的').trim();
  const stamp = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(ws, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `简历备份-${name}-${stamp}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function readJsonFile(file: File): Promise<WorkspaceData> {
  const text = await file.text();
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || (!parsed.zh && !parsed.en)) {
    throw new Error('文件格式不正确，请选择本工具导出的备份文件');
  }
  const presets = Array.isArray(parsed.presets) ? parsed.presets : [];
  const list = presets.length > 0 ? presets : createDefaultPresets();
  return {
    version: 1,
    buildToken: BUILD_TOKEN,
    zh: normalizeData(parsed.zh),
    en: normalizeData(parsed.en),
    presets: list,
    activePresetId:
      typeof parsed.activePresetId === 'string' &&
      list.some((p: ResumePreset) => p.id === parsed.activePresetId)
        ? parsed.activePresetId
        : list[0].id,
    passcode: typeof parsed.passcode === 'string' ? parsed.passcode : '',
  };
}
