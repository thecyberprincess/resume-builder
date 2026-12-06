import { useState } from 'react';
import {
  User,
  Briefcase,
  FolderGit2,
  GraduationCap,
  Wrench,
  Star,
  Plus,
  Trash2,
  ChevronDown,
  ChevronRight,
  Upload,
  Sparkles,
  Loader2,
  Check,
  X,
  Eye,
  EyeOff,
} from 'lucide-react';
import type { ResumeData, WorkExperience, Project, Education, Skill, Highlight } from '@/types';
import { isIncluded, uid } from '@/utils/resume';
import type { ToastType } from '@/components/Toast';
import AvatarImg from '@/components/AvatarImg';

interface Props {
  data: ResumeData;
  lang: 'zh' | 'en';
  onChange: (data: ResumeData) => void;
  onPolish: (args: {
    text: string;
    section: 'work' | 'project';
    title: string;
  }) => Promise<string | null>;
  notify: (text: string, type?: ToastType) => void;
}

type SectionKey = 'personal' | 'highlights' | 'work' | 'projects' | 'education' | 'skills';

function SectionShell({
  icon,
  title,
  hint,
  count,
  total,
  sectionKey,
  openSection,
  toggleSection,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  hint?: string;
  count: number;
  total: number;
  sectionKey: SectionKey;
  openSection: SectionKey | null;
  toggleSection: (k: SectionKey) => void;
  children: React.ReactNode;
}) {
  const isOpen = openSection === sectionKey;
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <button
        onClick={() => toggleSection(sectionKey)}
        className="flex w-full items-center gap-3 px-5 py-4 transition-colors hover:bg-slate-50"
      >
        <span className="text-slate-600">{icon}</span>
        <span className="flex-1 text-left">
          <span className="font-medium text-slate-800">{title}</span>
          {hint && <span className="ml-2 text-[11px] text-slate-400">{hint}</span>}
        </span>
        {total > 0 && (
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
              count === 0 ? 'bg-amber-50 text-amber-600' : 'bg-slate-100 text-slate-500'
            }`}
            title="写入简历条数 / 素材库总条数"
          >
            {count}/{total}
          </span>
        )}
        {isOpen ? (
          <ChevronDown className="h-4 w-4 text-slate-400" />
        ) : (
          <ChevronRight className="h-4 w-4 text-slate-400" />
        )}
      </button>
      {isOpen && <div className="space-y-4 px-5 pb-5 pt-1">{children}</div>}
    </div>
  );
}

function Field({
  label,
  action,
  children,
}: {
  label: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="block">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        {action}
      </div>
      {children}
    </div>
  );
}

const inputCls =
  'w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-800 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition';

/** 卡片：左上角「写入这份简历」开关，右上角删除；未勾选时内容变浅但仍可编辑 */
function EntryCard({
  included,
  onToggle,
  onDelete,
  children,
}: {
  included: boolean;
  onToggle: () => void;
  onDelete: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`relative space-y-3 rounded-lg border p-4 transition-colors ${
        included ? 'border-slate-100 bg-slate-50/60' : 'border-dashed border-slate-200 bg-white'
      }`}
    >
      <div className="flex items-center gap-2 pr-8">
        <button
          type="button"
          onClick={onToggle}
          title="切换：是否把这条经历写进当前这份简历"
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition ${
            included
              ? 'border-blue-100 bg-blue-50 text-blue-600 hover:bg-blue-100'
              : 'border-slate-200 bg-slate-100 text-slate-400 hover:bg-slate-200'
          }`}
        >
          {included ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
          {included ? '写入简历' : '仅存素材库'}
        </button>
      </div>
      <button
        onClick={onDelete}
        title="从素材库彻底删除"
        className="absolute right-3 top-3 text-slate-300 transition-colors hover:text-red-500"
      >
        <Trash2 className="h-4 w-4" />
      </button>
      <div className={included ? '' : 'opacity-70'}>{children}</div>
    </div>
  );
}

function SelectBtn({
  included,
  onClick,
}: {
  included: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title="切换：是否写入当前简历"
      className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md border transition ${
        included
          ? 'border-blue-500 bg-blue-500 text-white'
          : 'border-slate-300 bg-white text-transparent hover:border-blue-400'
      }`}
    >
      <Check className="h-3.5 w-3.5" />
    </button>
  );
}

export default function ResumeForm({ data, lang, onChange, onPolish, notify }: Props) {
  const [openSection, setOpenSection] = useState<SectionKey | null>('personal');
  const [polish, setPolish] = useState<Record<string, { loading?: boolean; result?: string }>>({});

  const toggle = (k: SectionKey) => setOpenSection((prev) => (prev === k ? null : k));

  const update = <K extends keyof ResumeData>(key: K, value: ResumeData[K]) =>
    onChange({ ...data, [key]: value });

  /* personal */
  const setPersonal = (patch: Partial<ResumeData['personal']>) =>
    update('personal', { ...data.personal, ...patch });

  /* highlights */
  const addHighlight = () =>
    update('highlights', [...data.highlights, { id: uid(), include: true, text: '' }]);
  const updateHighlight = (id: string, patch: Partial<Highlight>) =>
    update(
      'highlights',
      data.highlights.map((h) => (h.id === id ? { ...h, ...patch } : h))
    );
  const removeHighlight = (id: string) =>
    update(
      'highlights',
      data.highlights.filter((h) => h.id !== id)
    );

  /* work */
  const addWork = () => {
    const w: WorkExperience = {
      id: uid(),
      include: true,
      company: '',
      position: '',
      startDate: '',
      endDate: '',
      current: false,
      description: '',
    };
    update('workExperience', [...data.workExperience, w]);
  };
  const updateWork = (id: string, patch: Partial<WorkExperience>) =>
    update(
      'workExperience',
      data.workExperience.map((w) => (w.id === id ? { ...w, ...patch } : w))
    );
  const removeWork = (id: string) =>
    update(
      'workExperience',
      data.workExperience.filter((w) => w.id !== id)
    );

  /* projects */
  const addProject = () => {
    const p: Project = {
      id: uid(),
      include: true,
      name: '',
      link: '',
      description: '',
      techStack: '',
    };
    update('projects', [...data.projects, p]);
  };
  const updateProject = (id: string, patch: Partial<Project>) =>
    update(
      'projects',
      data.projects.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  const removeProject = (id: string) =>
    update(
      'projects',
      data.projects.filter((p) => p.id !== id)
    );

  /* education */
  const addEducation = () => {
    const e: Education = {
      id: uid(),
      include: true,
      school: '',
      degree: '',
      startDate: '',
      endDate: '',
      description: '',
    };
    update('education', [...data.education, e]);
  };
  const updateEducation = (id: string, patch: Partial<Education>) =>
    update(
      'education',
      data.education.map((e) => (e.id === id ? { ...e, ...patch } : e))
    );
  const removeEducation = (id: string) =>
    update(
      'education',
      data.education.filter((e) => e.id !== id)
    );

  /* skills */
  const addSkill = () => {
    const s: Skill = { id: uid(), include: true, name: '', level: 3 };
    update('skills', [...data.skills, s]);
  };
  const updateSkill = (id: string, patch: Partial<Skill>) =>
    update(
      'skills',
      data.skills.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  const removeSkill = (id: string) =>
    update(
      'skills',
      data.skills.filter((s) => s.id !== id)
    );

  /* AI 润色 */
  const runPolish = async (
    id: string,
    text: string,
    section: 'work' | 'project',
    title: string
  ) => {
    if (!text.trim()) {
      notify('这段还是空的，先写点内容再润色', 'error');
      return;
    }
    setPolish((prev) => ({ ...prev, [id]: { loading: true } }));
    try {
      const result = await onPolish({ text, section, title });
      if (result) setPolish((prev) => ({ ...prev, [id]: { result } }));
      else setPolish((prev) => ({ ...prev, [id]: {} }));
    } catch {
      setPolish((prev) => ({ ...prev, [id]: {} }));
    }
  };

  const applyPolish = (id: string, apply: (text: string) => void) => {
    const result = polish[id]?.result;
    if (!result) return;
    apply(result);
    setPolish((prev) => ({ ...prev, [id]: {} }));
    notify('已应用润色结果，可以继续微调', 'success');
  };

  const PolishButton = ({
    id,
    text,
    section,
    title,
    disabled,
  }: {
    id: string;
    text: string;
    section: 'work' | 'project';
    title: string;
    disabled?: boolean;
  }) => {
    const loading = polish[id]?.loading;
    return (
      <button
        type="button"
        onClick={() => runPolish(id, text, section, title)}
        disabled={loading || disabled}
        className="inline-flex items-center gap-1 rounded-md border border-violet-100 bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-600 transition hover:bg-violet-100 disabled:opacity-50"
      >
        {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
        {loading ? '润色中…' : 'AI 润色'}
      </button>
    );
  };

  const PolishResult = ({
    id,
    onAdopt,
  }: {
    id: string;
    onAdopt: () => void;
  }) => {
    const result = polish[id]?.result;
    if (!result) return null;
    return (
      <div className="rounded-lg border border-violet-200 bg-violet-50/60 p-3">
        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-violet-700">
          <Sparkles className="h-3 w-3" />
          润色结果（不覆盖原文，确认后再采用）
        </div>
        <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700">{result}</p>
        <div className="mt-2 flex gap-2">
          <button
            onClick={onAdopt}
            className="inline-flex items-center gap-1 rounded-md bg-violet-600 px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-violet-700"
          >
            <Check className="h-3 w-3" /> 采用
          </button>
          <button
            onClick={() => setPolish((prev) => ({ ...prev, [id]: {} }))}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-50"
          >
            <X className="h-3 w-3" /> 放弃
          </button>
        </div>
      </div>
    );
  };

  const workCount = data.workExperience.filter(isIncluded).length;
  const projectCount = data.projects.filter(isIncluded).length;
  const eduCount = data.education.filter(isIncluded).length;
  const skillCount = data.skills.filter(isIncluded).length;
  const highlightCount = data.highlights.filter(isIncluded).length;

  return (
    <div className="space-y-4">
      {/* Personal */}
      <SectionShell
        icon={<User className="h-5 w-5" />}
        title="个人信息"
        sectionKey="personal"
        count={1}
        total={0}
        openSection={openSection}
        toggleSection={toggle}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="姓名">
            <input
              className={inputCls}
              value={data.personal.fullName}
              onChange={(e) => setPersonal({ fullName: e.target.value })}
              placeholder="你的名字"
            />
          </Field>
          <Field label="求职意向 / 职位">
            <input
              className={inputCls}
              value={data.personal.title}
              onChange={(e) => setPersonal({ title: e.target.value })}
              placeholder="前端工程师"
            />
          </Field>
          <Field label="邮箱">
            <input
              className={inputCls}
              value={data.personal.email}
              onChange={(e) => setPersonal({ email: e.target.value })}
              placeholder="you@example.com"
            />
          </Field>
          <Field label="电话">
            <input
              className={inputCls}
              value={data.personal.phone}
              onChange={(e) => setPersonal({ phone: e.target.value })}
              placeholder="138-0000-0000"
            />
          </Field>
          <Field label="所在城市">
            <input
              className={inputCls}
              value={data.personal.location}
              onChange={(e) => setPersonal({ location: e.target.value })}
              placeholder="上海, 中国"
            />
          </Field>
          <Field label="个人网站">
            <input
              className={inputCls}
              value={data.personal.website}
              onChange={(e) => setPersonal({ website: e.target.value })}
              placeholder="yoursite.dev"
            />
          </Field>

          {/* 个人证件照上传组件 */}
          <div className="col-span-2">
            <Field label="个人证件照">
              <div className="flex items-center gap-3">
                {data.personal.avatarUrl ? (
                  <div className="group relative">
                    <AvatarImg
                      src={data.personal.avatarUrl}
                      alt="证件照预览"
                      className="h-12 w-12 rounded-md border border-slate-200 object-cover"
                      fallback={
                        <div className="flex h-12 w-12 items-center justify-center rounded-md border border-dashed border-slate-300 bg-slate-50 text-[10px] text-slate-400">
                          加载失败
                        </div>
                      }
                    />
                    <button
                      type="button"
                      onClick={() => setPersonal({ avatarUrl: '' })}
                      className="absolute -right-1 -top-1 rounded-full bg-red-500 p-0.5 text-white transition hover:bg-red-600"
                      title="移除照片"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : null}
                <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600 transition hover:bg-slate-50">
                  <Upload className="h-4 w-4 text-slate-400" />
                  <span>{data.personal.avatarUrl ? '重新选择照片' : '上传个人照片 (PNG/JPG)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onloadend = () => setPersonal({ avatarUrl: reader.result as string });
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
              </div>
            </Field>
          </div>
        </div>

        <Field label="个人简介">
          <textarea
            className={`${inputCls} min-h-[90px] resize-y`}
            value={data.personal.summary}
            onChange={(e) => setPersonal({ summary: e.target.value })}
            placeholder="一段简短的自我介绍..."
          />
        </Field>
      </SectionShell>

      {/* Highlights —— 特长 / 优势 */}
      <SectionShell
        icon={<Star className="h-5 w-5" />}
        title="核心优势"
        hint="特长与卖点，一行一条"
        sectionKey="highlights"
        count={highlightCount}
        total={data.highlights.length}
        openSection={openSection}
        toggleSection={toggle}
      >
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-500">
          写“可验证的差异点”：技能组合、稀缺经历、拿得出手的数据。这里全部保留，投不同岗位时再挑要展示哪几条。
        </p>
        {data.highlights.map((h) => (
          <div key={h.id} className="flex items-start gap-2.5">
            <div className="pt-2">
              <SelectBtn
                included={isIncluded(h)}
                onClick={() => updateHighlight(h.id, { include: !isIncluded(h) })}
              />
            </div>
            <textarea
              className={`${inputCls} min-h-[52px] flex-1 resize-y ${
                isIncluded(h) ? '' : 'text-slate-400'
              }`}
              value={h.text}
              onChange={(e) => updateHighlight(h.id, { text: e.target.value })}
              placeholder="例：既能写 Python 做 RAG，也能独立完成 B 端获客谈判"
            />
            <button
              onClick={() => removeHighlight(h.id)}
              className="pt-2 text-slate-300 transition hover:text-red-500"
              title="删除"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button
          onClick={addHighlight}
          className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-200 py-2.5 text-sm text-slate-400 transition hover:border-blue-400 hover:text-blue-500"
        >
          <Plus className="h-4 w-4" /> 添加一条优势
        </button>
      </SectionShell>

      {/* Work Experience */}
      <SectionShell
        icon={<Briefcase className="h-5 w-5" />}
        title="工作经历"
        hint="素材库里的经历不会丢"
        sectionKey="work"
        count={workCount}
        total={data.workExperience.length}
        openSection={openSection}
        toggleSection={toggle}
      >
        {data.workExperience.map((w) => (
          <EntryCard
            key={w.id}
            included={isIncluded(w)}
            onToggle={() => updateWork(w.id, { include: !isIncluded(w) })}
            onDelete={() => removeWork(w.id)}
          >
            <div className="grid grid-cols-2 gap-3">
              <Field label="公司">
                <input
                  className={inputCls}
                  value={w.company}
                  onChange={(e) => updateWork(w.id, { company: e.target.value })}
                  placeholder="公司名称"
                />
              </Field>
              <Field label="职位">
                <input
                  className={inputCls}
                  value={w.position}
                  onChange={(e) => updateWork(w.id, { position: e.target.value })}
                  placeholder="你的职位"
                />
              </Field>
              <Field label="开始时间">
                <input
                  type="month"
                  className={inputCls}
                  value={w.startDate}
                  onChange={(e) => updateWork(w.id, { startDate: e.target.value })}
                />
              </Field>
              <Field label="结束时间">
                <input
                  type="month"
                  className={inputCls}
                  value={w.endDate}
                  disabled={w.current}
                  onChange={(e) => updateWork(w.id, { endDate: e.target.value })}
                />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={w.current}
                onChange={(e) =>
                  updateWork(w.id, {
                    current: e.target.checked,
                    endDate: e.target.checked ? '' : w.endDate,
                  })
                }
                className="rounded border-slate-300"
              />
              至今
            </label>
            <Field label="工作描述" action={<PolishButton id={w.id} text={w.description} section="work" title={`${w.company} ${w.position}`} />}>
              <textarea
                className={`${inputCls} min-h-[80px] resize-y`}
                value={w.description}
                onChange={(e) => updateWork(w.id, { description: e.target.value })}
                placeholder="你的主要职责与成就，一行一条，用「• 」开头..."
              />
            </Field>
            <PolishResult
              id={w.id}
              onAdopt={() => applyPolish(w.id, (text) => updateWork(w.id, { description: text }))}
            />
          </EntryCard>
        ))}
        <button
          onClick={addWork}
          className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-200 py-2.5 text-sm text-slate-400 transition hover:border-blue-400 hover:text-blue-500"
        >
          <Plus className="h-4 w-4" /> 添加工作经历
        </button>
      </SectionShell>

      {/* Projects */}
      <SectionShell
        icon={<FolderGit2 className="h-5 w-5" />}
        title="项目经验"
        sectionKey="projects"
        count={projectCount}
        total={data.projects.length}
        openSection={openSection}
        toggleSection={toggle}
      >
        {data.projects.map((p) => (
          <EntryCard
            key={p.id}
            included={isIncluded(p)}
            onToggle={() => updateProject(p.id, { include: !isIncluded(p) })}
            onDelete={() => removeProject(p.id)}
          >
            <div className="grid grid-cols-2 gap-3">
              <Field label="项目名称">
                <input
                  className={inputCls}
                  value={p.name}
                  onChange={(e) => updateProject(p.id, { name: e.target.value })}
                  placeholder="项目名称"
                />
              </Field>
              <Field label="链接">
                <input
                  className={inputCls}
                  value={p.link}
                  onChange={(e) => updateProject(p.id, { link: e.target.value })}
                  placeholder="github.com/..."
                />
              </Field>
            </div>
            <Field label="技术栈 / 关键词">
              <input
                className={inputCls}
                value={p.techStack}
                onChange={(e) => updateProject(p.id, { techStack: e.target.value })}
                placeholder="React, TypeScript, ..."
              />
            </Field>
            <Field label="项目描述" action={<PolishButton id={p.id} text={p.description} section="project" title={p.name} />}>
              <textarea
                className={`${inputCls} min-h-[80px] resize-y`}
                value={p.description}
                onChange={(e) => updateProject(p.id, { description: e.target.value })}
                placeholder="项目简介与你的贡献..."
              />
            </Field>
            <PolishResult
              id={p.id}
              onAdopt={() => applyPolish(p.id, (text) => updateProject(p.id, { description: text }))}
            />
          </EntryCard>
        ))}
        <button
          onClick={addProject}
          className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-200 py-2.5 text-sm text-slate-400 transition hover:border-blue-400 hover:text-blue-500"
        >
          <Plus className="h-4 w-4" /> 添加项目
        </button>
      </SectionShell>

      {/* Education */}
      <SectionShell
        icon={<GraduationCap className="h-5 w-5" />}
        title="教育经历"
        sectionKey="education"
        count={eduCount}
        total={data.education.length}
        openSection={openSection}
        toggleSection={toggle}
      >
        {data.education.map((e) => (
          <EntryCard
            key={e.id}
            included={isIncluded(e)}
            onToggle={() => updateEducation(e.id, { include: !isIncluded(e) })}
            onDelete={() => removeEducation(e.id)}
          >
            <div className="grid grid-cols-2 gap-3">
              <Field label="学校">
                <input
                  className={inputCls}
                  value={e.school}
                  onChange={(ev) => updateEducation(e.id, { school: ev.target.value })}
                  placeholder="学校名称"
                />
              </Field>
              <Field label="学位 / 专业">
                <input
                  className={inputCls}
                  value={e.degree}
                  onChange={(ev) => updateEducation(e.id, { degree: ev.target.value })}
                  placeholder="本科 · 计算机科学"
                />
              </Field>
              <Field label="开始时间">
                <input
                  type="month"
                  className={inputCls}
                  value={e.startDate}
                  onChange={(ev) => updateEducation(e.id, { startDate: ev.target.value })}
                />
              </Field>
              <Field label="结束时间">
                <input
                  type="month"
                  className={inputCls}
                  value={e.endDate}
                  onChange={(ev) => updateEducation(e.id, { endDate: ev.target.value })}
                />
              </Field>
            </div>
            <Field label="备注">
              <textarea
                className={`${inputCls} min-h-[60px] resize-y`}
                value={e.description}
                onChange={(ev) => updateEducation(e.id, { description: ev.target.value })}
                placeholder="GPA、荣誉、相关课程..."
              />
            </Field>
          </EntryCard>
        ))}
        <button
          onClick={addEducation}
          className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-200 py-2.5 text-sm text-slate-400 transition hover:border-blue-400 hover:text-blue-500"
        >
          <Plus className="h-4 w-4" /> 添加教育经历
        </button>
      </SectionShell>

      {/* Skills */}
      <SectionShell
        icon={<Wrench className="h-5 w-5" />}
        title="技能"
        sectionKey="skills"
        count={skillCount}
        total={data.skills.length}
        openSection={openSection}
        toggleSection={toggle}
      >
        {data.skills.map((s) => (
          <div key={s.id} className="flex items-center gap-2.5">
            <SelectBtn
              included={isIncluded(s)}
              onClick={() => updateSkill(s.id, { include: !isIncluded(s) })}
            />
            <input
              className={`${inputCls} flex-1 ${isIncluded(s) ? '' : 'text-slate-400'}`}
              value={s.name}
              onChange={(e) => updateSkill(s.id, { name: e.target.value })}
              placeholder="技能名称"
            />
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  onClick={() => updateSkill(s.id, { level: n })}
                  className={`h-6 w-6 rounded-md text-xs font-bold transition ${
                    n <= s.level
                      ? 'bg-blue-500 text-white'
                      : 'bg-slate-100 text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <button
              onClick={() => removeSkill(s.id)}
              className="text-slate-300 transition hover:text-red-500"
              title="删除"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button
          onClick={addSkill}
          className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-200 py-2.5 text-sm text-slate-400 transition hover:border-blue-400 hover:text-blue-500"
        >
          <Plus className="h-4 w-4" /> 添加技能
        </button>
      </SectionShell>

      <p className="px-1 text-[11px] leading-relaxed text-slate-400">
        提示：取消「写入简历」只会让这条内容不进当前预览，素材仍然保存；想彻底删掉请点垃圾桶。
        {lang === 'en' && ' 英文版条目需要单独维护，翻译后会同步。'}
      </p>
    </div>
  );
}
