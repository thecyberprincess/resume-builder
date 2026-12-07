/** 所有可复用条目都带 include 标记：false = 留在素材库里，但这份简历不显示 */
export interface BaseEntry {
  id: string;
  include?: boolean;
}

export interface PersonalInfo {
  fullName: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  website?: string;
  summary: string;
  avatarUrl?: string;
}

export interface WorkExperience extends BaseEntry {
  company: string;
  position: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface Project extends BaseEntry {
  name: string;
  link: string;
  description: string;
  techStack: string;
}

export interface Education extends BaseEntry {
  id: string;
  school: string;
  degree: string;
  startDate: string;
  endDate: string;
  description: string;
}

export interface Skill extends BaseEntry {
  name: string;
  level: number; // 1-5
}

/** 核心优势 / 亮点：一行一个卖点，方便按岗位勾选 */
export interface Highlight extends BaseEntry {
  text: string;
}

export interface ResumeData {
  personal: PersonalInfo;
  highlights: Highlight[];
  workExperience: WorkExperience[];
  projects: Project[];
  education: Education[];
  skills: Skill[];
}

export type TemplateId = 'modern';

/** 一套「投递方案」：记录某个岗位方向要展示哪些条目 */
export interface ResumeSelection {
  highlights: string[];
  work: string[];
  projects: string[];
  education: string[];
  skills: string[];
}

export interface ResumePreset {
  id: string;
  name: string;
  createdAt: string;
  selection: ResumeSelection;
}

/** 存在浏览器本地的完整工作区 */
export interface WorkspaceData {
  version: number;
  /** 构建标记：与当前代码版本绑定，不匹配时自动重建，避免旧标签页把旧数据写回新键 */
  buildToken?: string;
  zh: ResumeData;
  en: ResumeData;
  presets: ResumePreset[];
  activePresetId: string | null;
  /** 用户自己的 DeepSeek API Key（BYOK），只存在本机 localStorage */
  apiKey: string;
}

export interface DiagnosisDimension {
  name: string;
  score: number;
  comment: string;
}

export interface DiagnosisIssue {
  level: 'high' | 'medium' | 'low';
  section: string;
  problem: string;
  suggestion: string;
}

export interface DiagnosisResult {
  score: number;
  verdict: string;
  dimensions: DiagnosisDimension[];
  issues: DiagnosisIssue[];
  strengths: string[];
}
