import type { ResumeData } from '@/types';
import { dateRange } from '@/utils/date';
import { visibleData } from '@/utils/resume';
import AvatarImg from '@/components/AvatarImg';

export default function ModernTemplate({ data }: { data: ResumeData }) {
  const { personal, highlights, workExperience, projects, education, skills } = visibleData(data);

  return (
    <div
      className="resume-page bg-white text-slate-700"
      style={{ fontFamily: '"Noto Sans SC", "PingFang SC", sans-serif' }}
    >
      {/* Header — compact：联系方式与姓名同排，省一行；无个人简介后顶栏按内容自适应，不留空 */}
      <header className="flex items-center justify-between gap-4 bg-gradient-to-br from-slate-800 to-slate-900 px-8 py-4 text-white">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <h1 className="text-2xl font-bold tracking-tight">{personal.fullName || '你的名字'}</h1>
            {personal.email && <span className="text-[11px] text-slate-300">{personal.email}</span>}
            {personal.phone && <span className="text-[11px] text-slate-300">{personal.phone}</span>}
            {personal.location && <span className="text-[11px] text-slate-300">{personal.location}</span>}
            {personal.website && <span className="text-[11px] text-slate-300">{personal.website}</span>}
          </div>
          {personal.title && <p className="mt-1 text-base text-blue-300">{personal.title}</p>}
        </div>

        <div className="flex h-20 w-[60px] flex-shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-700 bg-slate-800 shadow-sm">
          <AvatarImg
            src={personal.avatarUrl}
            alt="个人证件照"
            className="h-full w-full object-cover"
            fallback={<span className="text-[10px] text-slate-400">暂无照片</span>}
          />
        </div>
      </header>

      <div className="space-y-4 px-8 py-5">
        {education.length > 0 && (
          <section>
            <h2 className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-800">
              <span className="h-0.5 w-6 bg-blue-500" />
              教育经历
            </h2>
            <div className="space-y-2">
              {education.map((e) => (
                <div key={e.id}>
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-sm font-semibold text-slate-800">{e.school}</h3>
                    <span className="text-xs text-slate-400">{dateRange(e.startDate, e.endDate)}</span>
                  </div>
                  <p className="text-sm text-slate-600">{e.degree}</p>
                  {e.description && <p className="mt-0.5 text-sm text-slate-500">{e.description}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {highlights.length > 0 && (
          <section>
            <h2 className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-800">
              <span className="h-0.5 w-6 bg-blue-500" />
              核心优势
            </h2>
            <ul className="space-y-1">
              {highlights.map((h) => (
                <li key={h.id} className="flex gap-2 text-sm leading-relaxed text-slate-600">
                  <span className="mt-[7px] h-1 w-1 flex-shrink-0 rounded-full bg-blue-500" />
                  <span>{h.text}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {skills.length > 0 && (
          <section>
            <h2 className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-800">
              <span className="h-0.5 w-6 bg-blue-500" />
              技能与语言
            </h2>
            <div className="flex flex-wrap gap-2">
              {skills.map((s) => (
                <span
                  key={s.id}
                  className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700"
                >
                  {s.name}
                </span>
              ))}
            </div>
          </section>
        )}

        {workExperience.length > 0 && (
          <section>
            <h2 className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-800">
              <span className="h-0.5 w-6 bg-blue-500" />
              工作经历
            </h2>
            <div className="space-y-3">
              {workExperience.map((w) => (
                <div key={w.id}>
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-sm font-semibold text-slate-800">
                      {w.position} <span className="font-normal text-blue-600">@ {w.company}</span>
                    </h3>
                    <span className="text-xs text-slate-400">
                      {dateRange(w.startDate, w.endDate, w.current)}
                    </span>
                  </div>
                  {w.description && (
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                      {w.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {projects.length > 0 && (
          <section>
            <h2 className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-800">
              <span className="h-0.5 w-6 bg-blue-500" />
              项目经验
            </h2>
            <div className="space-y-3">
              {projects.map((p) => (
                <div key={p.id}>
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-sm font-semibold text-slate-800">
                      {p.name}
                      {p.link && <span className="ml-2 text-xs font-normal text-slate-400">{p.link}</span>}
                    </h3>
                    {p.techStack && (
                      <span className="text-xs font-medium text-blue-500">{p.techStack}</span>
                    )}
                  </div>
                  {p.description && (
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                      {p.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
