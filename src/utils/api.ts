import type { DiagnosisResult, ResumeData } from '@/types';

export const API_BASE = (import.meta.env.VITE_API_BASE as string) || 'http://localhost:3001';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function post<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      '连接不上本地后端（http://localhost:3001），请先在 server 目录执行 npm start',
      0
    );
  }

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  const payload = data as { error?: string } | null;

  if (!res.ok) {
    throw new ApiError(payload?.error || `请求失败（${res.status}）`, res.status);
  }
  if (!data) {
    throw new ApiError('后端返回内容为空', res.status);
  }
  return data as T;
}

export async function verifyPasscode(code: string) {
  return post<{ valid: boolean; remaining: number; total: number; used: number }>(
    '/api/passcode/verify',
    { code }
  );
}

export async function translateResume(zhData: ResumeData, passcode: string) {
  return post<ResumeData>('/api/translate', { zhData, userPasscode: passcode });
}

export async function optimizeSummary(args: {
  jdText: string;
  currentData: ResumeData;
  passcode: string;
}) {
  return post<{ newSummary: string; remaining: number }>('/api/optimize-summary', {
    jdText: args.jdText,
    currentData: args.currentData,
    userPasscode: args.passcode,
  });
}

export async function polishText(args: {
  text: string;
  section: 'work' | 'project';
  title: string;
  jd?: string;
  lang: 'zh' | 'en';
  passcode: string;
}) {
  return post<{ polished: string; remaining: number }>('/api/polish', {
    text: args.text,
    section: args.section,
    title: args.title,
    jd: args.jd || '',
    lang: args.lang,
    userPasscode: args.passcode,
  });
}

export async function diagnoseResume(args: {
  data: ResumeData;
  jd?: string;
  lang: 'zh' | 'en';
  passcode: string;
}) {
  return post<{ result: DiagnosisResult; remaining: number }>('/api/diagnose', {
    data: args.data,
    jd: args.jd || '',
    lang: args.lang,
    userPasscode: args.passcode,
  });
}
