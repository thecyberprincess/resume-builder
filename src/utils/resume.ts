import type { ResumeData, ResumeSelection } from '@/types';

export const uid = () => Math.random().toString(36).slice(2, 9);

/** include 缺省视为“写入简历”，保证老数据无感升级 */
export const isIncluded = (entry: { include?: boolean }) => entry.include !== false;

/** 只保留要展示的条目，供预览与 AI 使用 */
export function visibleData(data: ResumeData): ResumeData {
  return {
    ...data,
    highlights: data.highlights.filter(isIncluded),
    workExperience: data.workExperience.filter(isIncluded),
    projects: data.projects.filter(isIncluded),
    education: data.education.filter(isIncluded),
    skills: data.skills.filter(isIncluded),
  };
}

export function selectionOf(data: ResumeData): ResumeSelection {
  return {
    highlights: data.highlights.filter(isIncluded).map((e) => e.id),
    work: data.workExperience.filter(isIncluded).map((e) => e.id),
    projects: data.projects.filter(isIncluded).map((e) => e.id),
    education: data.education.filter(isIncluded).map((e) => e.id),
    skills: data.skills.filter(isIncluded).map((e) => e.id),
  };
}

export function applySelection(data: ResumeData, selection: ResumeSelection): ResumeData {
  const pick = (ids: string[]) => {
    const set = new Set(ids);
    return <T extends { id: string }>(item: T): T => ({ ...item, include: set.has(item.id) });
  };
  return {
    ...data,
    highlights: data.highlights.map(pick(selection.highlights)),
    workExperience: data.workExperience.map(pick(selection.work)),
    projects: data.projects.map(pick(selection.projects)),
    education: data.education.map(pick(selection.education)),
    skills: data.skills.map(pick(selection.skills)),
  };
}

export function includeAll(data: ResumeData): ResumeData {
  const on = <T extends { id: string }>(item: T): T => ({ ...item, include: true });
  return {
    ...data,
    highlights: data.highlights.map(on),
    workExperience: data.workExperience.map(on),
    projects: data.projects.map(on),
    education: data.education.map(on),
    skills: data.skills.map(on),
  };
}

export const countVisible = (data: ResumeData) =>
  data.highlights.filter(isIncluded).length +
  data.workExperience.filter(isIncluded).length +
  data.projects.filter(isIncluded).length +
  data.education.filter(isIncluded).length +
  data.skills.filter(isIncluded).length;

export const countAll = (data: ResumeData) =>
  data.highlights.length +
  data.workExperience.length +
  data.projects.length +
  data.education.length +
  data.skills.length;

/** 英文版是否落后于中文版（新增了条目但没重新翻译） */
export function missingTranslation(zh: ResumeData, en: ResumeData): boolean {
  const zhIds = [
    ...zh.highlights,
    ...zh.workExperience,
    ...zh.projects,
    ...zh.education,
    ...zh.skills,
  ].map((e) => e.id);
  const enIds = new Set(
    [...en.highlights, ...en.workExperience, ...en.projects, ...en.education, ...en.skills].map(
      (e) => e.id
    )
  );
  return zhIds.some((id) => !enIds.has(id));
}

const sameIds = (a: string[], b: string[]) =>
  a.length === b.length && a.every((id) => b.includes(id));

export function sameSelection(a: ResumeSelection, b: ResumeSelection): boolean {
  return (
    sameIds(a.highlights, b.highlights) &&
    sameIds(a.work, b.work) &&
    sameIds(a.projects, b.projects) &&
    sameIds(a.education, b.education) &&
    sameIds(a.skills, b.skills)
  );
}

