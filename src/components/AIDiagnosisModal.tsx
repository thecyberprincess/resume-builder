import { useState } from 'react';
import {
  X,
  Loader2,
  Sparkles,
  Copy,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Info,
  ThumbsUp,
} from 'lucide-react';
import type { DiagnosisResult } from '@/types';

interface Props {
  open: boolean;
  loading: boolean;
  result: DiagnosisResult | null;
  error: string;
  jd: string;
  onJdChange: (v: string) => void;
  onRun: () => void;
  onClose: () => void;
  onCopy: (text: string) => void;
}

const scoreColor = (s: number) =>
  s >= 85 ? '#10b981' : s >= 70 ? '#3b82f6' : s >= 55 ? '#f59e0b' : '#f43f5e';

const scoreText = (s: number) =>
  s >= 85 ? '很能打' : s >= 70 ? '有竞争力' : s >= 55 ? '还需打磨' : '问题较多';

const levelMeta = {
  high: {
    label: '高优先级',
    cls: 'bg-rose-50 text-rose-600 border-rose-100',
    icon: <AlertTriangle className="h-3.5 w-3.5" />,
  },
  medium: {
    label: '中优先级',
    cls: 'bg-amber-50 text-amber-600 border-amber-100',
    icon: <Info className="h-3.5 w-3.5" />,
  },
  low: {
    label: '可优化',
    cls: 'bg-slate-50 text-slate-500 border-slate-200',
    icon: <CheckCircle2 className="h-3.5 w-3.5" />,
  },
} as const;

export default function AIDiagnosisModal({
  open,
  loading,
  result,
  error,
  jd,
  onJdChange,
  onRun,
  onClose,
  onCopy,
}: Props) {
  const [showJd, setShowJd] = useState(false);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm print:hidden">
      <div className="animate-pop flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50">
              <Sparkles className="h-4 w-4 text-violet-600" />
            </span>
            <div>
              <h3 className="font-bold leading-tight text-slate-800">AI 简历诊断</h3>
              <p className="text-xs text-slate-400">按招聘官视角逐条挑毛病，给出可直接替换的改法</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 transition hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="thin-scroll flex-1 overflow-y-auto px-6 py-5">
          {/* JD 输入（结果出来后可继续补充再重跑） */}
          <div className="mb-4">
            <button
              onClick={() => setShowJd((v) => !v)}
              className="flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              {showJd ? '收起' : jd ? '已关联岗位 JD，点击修改' : '添加目标岗位 JD（可选，加上后匹配度评分更准）'}
            </button>
            {showJd && (
              <textarea
                rows={5}
                value={jd}
                onChange={(e) => onJdChange(e.target.value)}
                placeholder="粘贴岗位 JD，诊断会针对这个岗位打分并给出关键词建议..."
                className="mt-2 w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20"
              />
            )}
          </div>

          {!result && !loading && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
                <p className="text-sm font-medium text-slate-700">诊断会检查这些维度</p>
                <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-500">
                  <li>· 内容完整度（缺不缺模块）</li>
                  <li>· 岗位匹配度（跟 JD 对不对得上）</li>
                  <li>· 成果量化（有没有数据）</li>
                  <li>· 表达与结构（动词、长度、层级）</li>
                  <li>· 关键词覆盖（能不能过筛选）</li>
                  <li>· 篇幅与版面（是否一页读完）</li>
                </ul>
              </div>

              <p className="text-xs leading-relaxed text-slate-400">
                诊断只读取"写入这份简历"的条目，被排除在外的经历不会被评价。每次诊断消耗 1 次 AI 额度。
              </p>
            </div>
          )}

          {loading && (
            <div className="flex flex-col items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-violet-500" />
              <p className="mt-4 text-sm font-medium text-slate-600">AI 正在逐条检查你的简历…</p>
              <p className="mt-1 text-xs text-slate-400">通常需要 10-25 秒，请不要关闭窗口</p>
              <div className="mt-6 w-full max-w-md space-y-2">
                {[90, 75, 85, 60].map((w, i) => (
                  <div
                    key={i}
                    className="h-3 animate-pulse rounded bg-slate-100"
                    style={{ width: `${w}%`, animationDelay: `${i * 120}ms` }}
                  />
                ))}
              </div>
            </div>
          )}

          {error && !loading && (
            <div className="rounded-lg border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {result && !loading && (
            <div className="space-y-5">
              {/* 总分 */}
              <div className="flex items-center gap-5 rounded-xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white p-5">
                <div
                  className="relative h-24 w-24 flex-shrink-0 rounded-full"
                  style={{
                    background: `conic-gradient(${scoreColor(result.score)} ${result.score * 3.6}deg, #e8edf3 0deg)`,
                  }}
                >
                  <div className="absolute inset-[7px] flex flex-col items-center justify-center rounded-full bg-white">
                    <span className="text-2xl font-bold text-slate-800">{result.score}</span>
                    <span className="text-[10px] text-slate-400">/ 100</span>
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium" style={{ color: scoreColor(result.score) }}>
                    {scoreText(result.score)}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">{result.verdict}</p>
                  {result.strengths.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {result.strengths.map((s, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 rounded-full border border-emerald-100 bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-700"
                        >
                          <ThumbsUp className="h-3 w-3" />
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* 维度 */}
              {result.dimensions.length > 0 && (
                <div>
                  <h4 className="mb-2 text-sm font-bold text-slate-800">六维打分</h4>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {result.dimensions.map((d, i) => (
                      <div key={i} className="rounded-lg border border-slate-100 bg-white p-3">
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700">{d.name}</span>
                          <span className="font-semibold" style={{ color: scoreColor(d.score) }}>
                            {d.score}
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${d.score}%`, background: scoreColor(d.score) }}
                          />
                        </div>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">{d.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 问题清单 */}
              {result.issues.length > 0 && (
                <div>
                  <h4 className="mb-2 text-sm font-bold text-slate-800">
                    待改问题 <span className="font-normal text-slate-400">（{result.issues.length} 条）</span>
                  </h4>
                  <div className="space-y-2.5">
                    {result.issues.map((issue, i) => {
                      const meta = levelMeta[issue.level] || levelMeta.low;
                      return (
                        <div key={i} className="rounded-lg border border-slate-100 bg-white p-3.5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${meta.cls}`}
                            >
                              {meta.icon}
                              {meta.label}
                            </span>
                            <span className="text-[11px] text-slate-400">{issue.section}</span>
                          </div>
                          <p className="mt-2 text-sm font-medium leading-relaxed text-slate-800">
                            {issue.problem}
                          </p>
                          <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2">
                            <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-600">
                              {issue.suggestion}
                            </p>
                          </div>
                          <button
                            onClick={() =>
                              onCopy(`【${issue.section}】${issue.problem}\n→ ${issue.suggestion}`)
                            }
                            className="mt-2 inline-flex items-center gap-1 text-[11px] text-slate-400 transition hover:text-blue-600"
                          >
                            <Copy className="h-3 w-3" />
                            复制问题与建议
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-6 py-3.5">
          <span className="text-xs text-slate-400">
            {result ? `本次诊断消耗 1 次额度 · 建议逐条改完再重跑` : '每次诊断消耗 1 次 AI 额度'}
          </span>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-200/60"
            >
              关闭
            </button>
            <button
              onClick={onRun}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-violet-600/20 transition hover:bg-violet-700 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> 诊断中…
                </>
              ) : result ? (
                <>
                  <RotateCcw className="h-4 w-4" /> 重新诊断
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" /> 开始诊断
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
