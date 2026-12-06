import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileText,
  Download,
  Sparkles,
  Loader2,
  Target,
  X,
  KeyRound,
  Database,
  Plus,
  Trash2,
  ChevronDown,
  Save,
  Layers,
  Stethoscope,
  ScanLine,
  RefreshCw,
  FileJson,
  FolderOpen,
  RotateCcw,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import ResumeForm from '@/components/ResumeForm';
import ModernTemplate from '@/templates/ModernTemplate';
import ToastStack, { type ToastItem, type ToastType } from '@/components/Toast';
import AIDiagnosisModal from '@/components/AIDiagnosisModal';
import PasscodeModal from '@/components/PasscodeModal';
import type { DiagnosisResult, ResumeData, ResumePreset, WorkspaceData } from '@/types';
import {
  ApiError,
  diagnoseResume,
  optimizeSummary,
  polishText,
  translateResume,
  verifyPasscode,
} from '@/utils/api';
import {
  clearWorkspace,
  createEmptyWorkspace,
  downloadJson,
  loadWorkspace,
  readJsonFile,
  saveWorkspace,
} from '@/utils/storage';
import {
  applySelection,
  includeAll,
  missingTranslation,
  sameSelection,
  selectionOf,
  uid,
  visibleData,
} from '@/utils/resume';

export default function App() {
  const [ws, setWs] = useState<WorkspaceData>(() => loadWorkspace() ?? createEmptyWorkspace());
  const [lang, setLang] = useState<'zh' | 'en'>('zh');

  const [isTranslating, setIsTranslating] = useState(false);
  const [isJdModalOpen, setIsJdModalOpen] = useState(false);
  const [jdText, setJdText] = useState('');
  const [isAnalyzingJd, setIsAnalyzingJd] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');

  const [diagOpen, setDiagOpen] = useState(false);
  const [diagLoading, setDiagLoading] = useState(false);
  const [diagResult, setDiagResult] = useState<DiagnosisResult | null>(null);
  const [diagError, setDiagError] = useState('');

  const [pcOpen, setPcOpen] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [presetNameEdit, setPresetNameEdit] = useState<string | null>(null);
  const [dataMenuOpen, setDataMenuOpen] = useState(false);
  const [guideDismissed, setGuideDismissed] = useState(false);
  const [assetOpen, setAssetOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const currentData = lang === 'zh' ? ws.zh : ws.en;
  const activePreset = useMemo(
    () => ws.presets.find((p) => p.id === ws.activePresetId) ?? null,
    [ws.presets, ws.activePresetId]
  );
  const presetDirty = activePreset
    ? !sameSelection(selectionOf(ws.zh), activePreset.selection)
    : false;

  /* ---------------- 本地持久化 ---------------- */
  useEffect(() => {
    const timer = setTimeout(() => saveWorkspace(ws), 400);
    return () => clearTimeout(timer);
  }, [ws]);

  useEffect(() => {
    if (!ws.passcode) return;
    verifyPasscode(ws.passcode)
      .then((r) => setRemaining(r.valid ? r.remaining : 0))
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------------- 通用 ---------------- */
  const notify = (text: string, type: ToastType = 'info') => {
    const id = uid();
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3800);
  };

  const handleApiError = (err: unknown) => {
    const e = err as ApiError;
    if (e?.status === 403) {
      setPcOpen(true);
      notify(e.message, 'error');
      return;
    }
    notify(e?.message || '操作失败，请稍后重试', 'error');
  };

  const handleDataChange = (newData: ResumeData) =>
    setWs((prev) => (lang === 'zh' ? { ...prev, zh: newData } : { ...prev, en: newData }));

  const handleExport = async () => {
    const prevTitle = document.title;
    const name = (currentData.personal.fullName || '我的').trim();
    const label = lang === 'zh' ? '中文简历' : '英文简历';
    const fileName = `${name}-${label}.pdf`;
    document.title = `${name}-${label}`;

    try {
      const res = await fetch('/api/export-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName, html: document.documentElement.outerHTML }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || '导出失败');
      const data = await res.json();
      notify(`已保存到 ${data.path}`, 'success');
    } catch {
      // 后端未启动时回退到浏览器打印
      notify('后端未启动，已改用浏览器打印；请在保存窗口选择 U 盘', 'error');
      window.print();
    } finally {
      setTimeout(() => {
        document.title = prevTitle;
      }, 1200);
    }
  };

  /* ---------------- AI ---------------- */
  const handleAITranslate = async () => {
    setIsTranslating(true);
    try {
      const res = (await translateResume(ws.zh, ws.passcode)) as ResumeData & { remaining?: number };
      const { remaining: left, ...data } = res;
      setWs((prev) => ({ ...prev, en: data as ResumeData }));
      if (typeof left === 'number') setRemaining(left);
      setLang('en');
      notify('已生成英文版，素材库条目已同步', 'success');
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setOcrStatus('正在识别图片中的文本…');
    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('chi_sim+eng');
      const ret = await worker.recognize(file);
      setJdText((prev) => (prev ? `${prev}\n\n${ret.data.text}` : ret.data.text));
      await worker.terminate();
      notify('岗位截图已识别为文字', 'success');
    } catch (err) {
      console.error(err);
      notify('图片识别失败，建议直接粘贴 JD 文本', 'error');
    } finally {
      setOcrStatus('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleGenerateSummary = async () => {
    if (!jdText.trim()) {
      notify('请先输入或上传岗位 JD 内容', 'error');
      return;
    }
    setIsAnalyzingJd(true);
    try {
      const res = await optimizeSummary({
        jdText,
        currentData: visibleData(currentData),
        passcode: ws.passcode,
      });
      setRemaining(res.remaining);
      setWs((prev) =>
        lang === 'zh'
          ? { ...prev, zh: { ...prev.zh, personal: { ...prev.zh.personal, summary: res.newSummary } } }
          : { ...prev, en: { ...prev.en, personal: { ...prev.en.personal, summary: res.newSummary } } }
      );
      setIsJdModalOpen(false);
      notify('个人简介已按目标岗位重写', 'success');
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsAnalyzingJd(false);
    }
  };

  const handlePolish = async ({
    text,
    section,
    title,
  }: {
    text: string;
    section: 'work' | 'project';
    title: string;
  }) => {
    try {
      const res = await polishText({
        text,
        section,
        title,
        jd: jdText,
        lang,
        passcode: ws.passcode,
      });
      setRemaining(res.remaining);
      return res.polished;
    } catch (err) {
      handleApiError(err);
      return null;
    }
  };

  const runDiagnosis = async () => {
    setDiagLoading(true);
    setDiagError('');
    try {
      const res = await diagnoseResume({
        data: visibleData(currentData),
        jd: jdText,
        lang,
        passcode: ws.passcode,
      });
      setDiagResult(res.result);
      setRemaining(res.remaining);
      if (res.remaining <= 0) notify('AI 额度已用完，可在激活码面板补充', 'info');
    } catch (err) {
      const e = err as ApiError;
      setDiagError(e?.message || '诊断失败');
      if (e?.status === 403) setPcOpen(true);
    } finally {
      setDiagLoading(false);
    }
  };

  /* ---------------- 投递方案 ---------------- */
  const handlePresetSelect = (id: string) => {
    if (!id) {
      setWs((prev) => ({
        ...prev,
        zh: includeAll(prev.zh),
        en: includeAll(prev.en),
        activePresetId: null,
      }));
      notify('已显示全部条目', 'info');
      return;
    }
    const preset = ws.presets.find((p) => p.id === id);
    if (!preset) return;
    setWs((prev) => ({
      ...prev,
      zh: applySelection(prev.zh, preset.selection),
      en: applySelection(prev.en, preset.selection),
      activePresetId: preset.id,
    }));
    notify(`已切换到「${preset.name}」`, 'success');
  };

  const handleSavePreset = () => {
    const name = (presetNameEdit || '').trim();
    if (!name) return;
    const selection = selectionOf(ws.zh);
    const existing = ws.presets.find((p) => p.name === name);
    if (existing) {
      setWs((prev) => ({
        ...prev,
        presets: prev.presets.map((p) => (p.id === existing.id ? { ...p, selection } : p)),
        activePresetId: existing.id,
      }));
      notify(`已覆盖方案「${name}」`, 'success');
    } else {
      const preset: ResumePreset = {
        id: uid(),
        name,
        createdAt: new Date().toISOString(),
        selection,
      };
      setWs((prev) => ({
        ...prev,
        presets: [...prev.presets, preset],
        activePresetId: preset.id,
      }));
      notify(`已保存方案「${name}」`, 'success');
    }
    setPresetNameEdit(null);
  };

  const handleUpdatePreset = () => {
    if (!activePreset) return;
    const selection = selectionOf(ws.zh);
    setWs((prev) => ({
      ...prev,
      presets: prev.presets.map((p) => (p.id === activePreset.id ? { ...p, selection } : p)),
    }));
    notify(`已更新「${activePreset.name}」的勾选`, 'success');
  };

  const handleDeletePreset = () => {
    if (!activePreset) return;
    setWs((prev) => ({
      ...prev,
      presets: prev.presets.filter((p) => p.id !== activePreset.id),
      activePresetId: null,
    }));
    notify('方案已删除，简历内容未变', 'info');
  };

  /* ---------------- 备份 / 恢复 ---------------- */
  const handleImport = async (file: File) => {
    try {
      const data = await readJsonFile(file);
      setWs(data);
      notify('备份已导入', 'success');
    } catch (err) {
      notify((err as Error).message || '导入失败，请检查文件', 'error');
    } finally {
      if (importRef.current) importRef.current.value = '';
    }
  };

  const handleReset = () => {
    if (!window.confirm('将清空浏览器里保存的简历与方案（已导出的备份不受影响），确定吗？')) return;
    clearWorkspace();
    setWs(createEmptyWorkspace());
    setDiagResult(null);
    setRemaining(null);
    notify('已恢复为初始数据', 'info');
  };

  type HiddenItem = { id: string; section: 'highlights' | 'workExperience' | 'projects' | 'education' | 'skills'; label: string };
  const hiddenItems: HiddenItem[] = [
    ...ws.zh.highlights.filter((x) => x.include === false).map((x): HiddenItem => ({ id: x.id, section: 'highlights', label: x.text })),
    ...ws.zh.workExperience.filter((x) => x.include === false).map((x): HiddenItem => ({ id: x.id, section: 'workExperience', label: `${x.company} · ${x.position}` })),
    ...ws.zh.projects.filter((x) => x.include === false).map((x): HiddenItem => ({ id: x.id, section: 'projects', label: x.name })),
    ...ws.zh.education.filter((x) => x.include === false).map((x): HiddenItem => ({ id: x.id, section: 'education', label: x.school })),
    ...ws.zh.skills.filter((x) => x.include === false).map((x): HiddenItem => ({ id: x.id, section: 'skills', label: x.name })),
  ];
  const hiddenCount = hiddenItems.length;

  /** 把素材库里的某条加入简历（同步中英文两版） */
  const addToResume = (item: HiddenItem) =>
    setWs((prev) => {
      const add = (d: ResumeData): ResumeData => ({
        ...d,
        [item.section]: (d[item.section] as { id: string; include?: boolean }[]).map((x) =>
          x.id === item.id ? { ...x, include: true } : x
        ),
      });
      return { ...prev, zh: add(prev.zh), en: add(prev.en) };
    });

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      {/* 顶部导航栏 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-2.5">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-600" />
            <span className="font-semibold text-slate-800">简历工坊</span>
          </div>

          <button
            onClick={() => setSidebarCollapsed((v) => !v)}
            title={sidebarCollapsed ? '展开编辑栏' : '收起编辑栏'}
            aria-label={sidebarCollapsed ? '展开编辑栏' : '收起编辑栏'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-700"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>

          <div className="mx-1 hidden h-5 w-px bg-slate-200 sm:block" />

          {/* 语言切换 */}
          <div className="flex rounded-lg bg-slate-100 p-0.5">
            {(['zh', 'en'] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  lang === l ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {l === 'zh' ? '中文' : 'English'}
              </button>
            ))}
          </div>

          <button
            onClick={handleAITranslate}
            disabled={isTranslating}
            className="flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-600 shadow-sm transition hover:bg-indigo-100 disabled:opacity-50"
          >
            {isTranslating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {isTranslating ? '翻译中…' : 'AI 翻译'}
          </button>

          <button
            onClick={() => setIsJdModalOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700 shadow-sm transition hover:bg-emerald-100"
          >
            <Target className="h-4 w-4" />
            JD 匹配简介
          </button>

          <button
            onClick={() => setDiagOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-3 py-1.5 text-sm font-medium text-violet-700 shadow-sm transition hover:bg-violet-100"
          >
            <Stethoscope className="h-4 w-4" />
            AI 诊断
          </button>

          <div className="flex-1" />

          {/* AI 额度 */}
          <button
            onClick={() => setPcOpen(true)}
            title="查看 / 更换激活码"
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              remaining === 0
                ? 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100'
                : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            {remaining === null ? '未激活' : `剩余 ${remaining} 次`}
          </button>

          {/* 数据菜单 */}
          <div className="relative">
            <button
              onClick={() => setDataMenuOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
            >
              <Database className="h-3.5 w-3.5" />
              数据
              <ChevronDown className="h-3 w-3 text-slate-400" />
            </button>
            {dataMenuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setDataMenuOpen(false)} />
                <div className="animate-pop absolute right-0 top-full z-20 mt-1.5 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
                  <button
                    onClick={async () => {
                      setDataMenuOpen(false);
                      const name = (ws.zh.personal.fullName || '我的').trim();
                      const fileName = `简历备份-${name}-${new Date().toISOString().slice(0, 10)}.json`;
                      try {
                        const res = await fetch('/api/save-json', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ fileName, data: ws }),
                        });
                        if (!res.ok) throw new Error('保存失败');
                        const data = await res.json();
                        notify(`备份已保存到 ${data.path}`, 'success');
                      } catch {
                        downloadJson(ws);
                        notify('后端未启动，备份已下载到浏览器默认目录', 'error');
                      }
                    }}
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-sm text-slate-600 transition hover:bg-slate-50"
                  >
                    <FileJson className="h-4 w-4 text-slate-400" />
                    导出备份（JSON）
                  </button>
                  <button
                    onClick={() => {
                      importRef.current?.click();
                      setDataMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-sm text-slate-600 transition hover:bg-slate-50"
                  >
                    <FolderOpen className="h-4 w-4 text-slate-400" />
                    导入备份
                  </button>
                  <div className="my-1 h-px bg-slate-100" />
                  <button
                    onClick={() => {
                      handleReset();
                      setDataMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-sm text-rose-600 transition hover:bg-rose-50"
                  >
                    <RotateCcw className="h-4 w-4" />
                    清空并恢复初始数据
                  </button>
                  <p className="px-3.5 pb-1 pt-1.5 text-[11px] leading-relaxed text-slate-400">
                    数据自动保存在浏览器；导出文件由后端写入 server/exports（可用 RESUME_SAVE_DIR 修改）
                  </p>
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden text-[11px] text-slate-400 lg:inline">导出目录：server/exports</span>
            <button
              onClick={handleExport}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700"
            >
              <Download className="h-4 w-4" />
              导出 PDF
            </button>
          </div>
        </div>
      </header>

      {/* 主体 */}
      <div className="flex flex-1 overflow-hidden">
        {/* 左侧表单（可收起） */}
        <aside
          className={`thin-scroll flex-shrink-0 overflow-y-auto overflow-x-hidden border-r border-slate-200 bg-slate-50 transition-[width] duration-300 ease-in-out print:hidden ${
            sidebarCollapsed ? 'w-0 border-r-0' : 'w-[462px]'
          }`}
        >
          <div className="w-[462px] p-5">
            {/* 投递方案 */}
            <div className="mb-4 rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 flex-shrink-0 text-slate-400" />
                <span className="flex-shrink-0 text-xs font-medium text-slate-500">投递方案</span>
                <select
                  value={ws.activePresetId ?? ''}
                  onChange={(e) => handlePresetSelect(e.target.value)}
                  className="min-w-0 flex-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="">全部显示（不分组）</option>
                  {ws.presets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => setPresetNameEdit(activePreset ? `${activePreset.name} 副本` : '')}
                  title="把当前勾选存成一个方案"
                  className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600 transition hover:bg-blue-100"
                >
                  <Plus className="h-4 w-4" />
                </button>
                {activePreset && (
                  <button
                    onClick={handleDeletePreset}
                    title="删除这个方案（不影响简历内容）"
                    className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md text-slate-300 transition hover:bg-rose-50 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              {presetDirty && activePreset && (
                <div className="mt-2 flex items-center justify-between rounded-md bg-amber-50 px-2.5 py-1.5">
                  <span className="text-[11px] text-amber-700">勾选已调整，未同步到方案</span>
                  <button
                    onClick={handleUpdatePreset}
                    className="text-[11px] font-medium text-amber-800 underline-offset-2 hover:underline"
                  >
                    更新方案
                  </button>
                </div>
              )}

              {presetNameEdit !== null && (
                <div className="mt-2 flex gap-2">
                  <input
                    autoFocus
                    value={presetNameEdit}
                    onChange={(e) => setPresetNameEdit(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSavePreset();
                      if (e.key === 'Escape') setPresetNameEdit(null);
                    }}
                    placeholder="方案名，如：运营岗 / 财务岗"
                    className="min-w-0 flex-1 rounded-md border border-slate-200 px-2 py-1.5 text-sm outline-none transition placeholder:text-slate-300 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20"
                  />
                  <button
                    onClick={handleSavePreset}
                    className="flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700"
                  >
                    <Save className="h-3.5 w-3.5" />
                    保存
                  </button>
                  <button
                    onClick={() => setPresetNameEdit(null)}
                    className="rounded-md border border-slate-200 px-2 py-1.5 text-xs text-slate-500 transition hover:bg-slate-50"
                  >
                    取消
                  </button>
                </div>
              )}

              <div className="mt-2">
                <button
                  onClick={() => setAssetOpen((v) => !v)}
                  className="flex w-full items-center justify-between rounded-md bg-slate-50 px-2.5 py-1.5 text-left text-[11px] font-medium text-slate-500 transition hover:bg-slate-100"
                >
                  <span className="flex items-center gap-1.5">
                    <Database className="h-3 w-3" />
                    素材库（未写入简历）：{hiddenCount} 条
                  </span>
                  <ChevronDown className={`h-3 w-3 transition-transform ${assetOpen ? 'rotate-180' : ''}`} />
                </button>
                {assetOpen && (
                  <div className="mt-1.5 space-y-1 rounded-md border border-slate-100 p-1.5">
                    {hiddenItems.length === 0 ? (
                      <p className="px-1 py-1 text-[11px] text-slate-400">没有隐藏条目，所有内容都在简历里。</p>
                    ) : (
                      hiddenItems.map((item) => (
                        <div
                          key={`${item.section}-${item.id}`}
                          className="flex items-center gap-2 rounded px-1.5 py-1 text-[11px] hover:bg-slate-50"
                        >
                          <span className="min-w-0 flex-1 truncate text-slate-500" title={item.label}>
                            {item.label}
                          </span>
                          <button
                            onClick={() => addToResume(item)}
                            className="flex-shrink-0 rounded border border-blue-100 bg-blue-50 px-1.5 py-0.5 text-blue-600 transition hover:bg-blue-100"
                          >
                            加入简历
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                  下方每张卡片左上角的「写入简历 / 仅存素材库」按钮即可切换，右侧预览会实时更新。
                </p>
              </div>
            </div>

            <div className="mb-4">
              <h2 className="text-lg font-bold text-slate-800">
                {lang === 'zh' ? '编辑简历' : 'Edit resume'}
              </h2>
              <p className="mt-0.5 text-sm text-slate-400">
                {lang === 'zh'
                  ? '内容自动保存在本机，换岗位只需重新勾选'
                  : 'Saved locally — just re-check items for another role'}
              </p>
            </div>

            {lang === 'en' && missingTranslation(ws.zh, ws.en) && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
                <RefreshCw className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-600" />
                <div className="text-[11px] leading-relaxed text-amber-800">
                  中文素材库有新增条目，英文版还没同步。
                  <button
                    onClick={handleAITranslate}
                    className="ml-1 font-medium underline underline-offset-2"
                  >
                    重新翻译
                  </button>
                </div>
              </div>
            )}

            <ResumeForm
              data={currentData}
              lang={lang}
              onChange={handleDataChange}
              onPolish={handlePolish}
              notify={notify}
            />
          </div>
        </aside>

        {/* 右侧预览 */}
        <main className="flex flex-1 justify-center overflow-y-auto bg-slate-200/50 px-4 py-8 print:block print:overflow-visible print:bg-white print:p-0">
          <div
            id="resume-print-area"
            className="resume-shadow w-[794px] flex-shrink-0 print:w-full print:shadow-none"
          >
            <ModernTemplate data={currentData} />
          </div>
        </main>
      </div>

      {/* JD 匹配弹窗 */}
      {isJdModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm print:hidden">
          <div className="animate-pop w-full max-w-lg overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-6 py-4">
              <div className="flex items-center gap-2">
                <Target className="h-5 w-5 text-emerald-600" />
                <h3 className="font-bold text-slate-800">按岗位 JD 重写个人简介</h3>
              </div>
              <button
                onClick={() => setIsJdModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 transition hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  岗位要求（可粘贴文字或上传截图）
                </label>
                <textarea
                  rows={7}
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  placeholder="在此粘贴招聘岗位的 JD 要求文本..."
                  className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200"
                >
                  <ScanLine className="h-3.5 w-3.5" />
                  上传岗位截图识别文字
                </button>
                {ocrStatus && <span className="animate-pulse text-xs text-emerald-600">{ocrStatus}</span>}
              </div>

              <p className="text-[11px] leading-relaxed text-slate-400">
                只会重写左侧个人简介，其他内容不动。这段 JD 也会作为「AI 润色 / 诊断」的参考岗位。
              </p>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-3.5">
              <button
                onClick={() => setIsJdModalOpen(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-200/60"
              >
                取消
              </button>
              <button
                onClick={handleGenerateSummary}
                disabled={isAnalyzingJd || !jdText.trim()}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:opacity-50"
              >
                {isAnalyzingJd ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    生成中…
                  </>
                ) : (
                  '生成匹配简介'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 诊断弹窗 */}
      <AIDiagnosisModal
        open={diagOpen}
        loading={diagLoading}
        result={diagResult}
        error={diagError}
        jd={jdText}
        onJdChange={setJdText}
        onRun={runDiagnosis}
        onClose={() => setDiagOpen(false)}
        onCopy={(text) => {
          navigator.clipboard?.writeText(text).then(
            () => notify('已复制到剪贴板', 'success'),
            () => notify('复制失败，请手动选择文本', 'error')
          );
        }}
      />

      {/* 激活码 */}
      <PasscodeModal
        open={pcOpen}
        current={ws.passcode}
        remaining={remaining}
        onClose={() => setPcOpen(false)}
        onSaved={(code, left) => {
          setWs((prev) => ({ ...prev, passcode: code }));
          setRemaining(left);
        }}
      />

      {/* 导入备份的隐藏 input */}
      <input
        ref={importRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleImport(file);
        }}
      />

      <ToastStack items={toasts} onClose={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />

      {/* 未激活时的引导 */}
      {!ws.passcode && !guideDismissed && (
        <div className="fixed bottom-5 right-5 z-40 max-w-[260px] rounded-xl border border-indigo-100 bg-white p-3.5 shadow-lg print:hidden">
          <button
            onClick={() => setGuideDismissed(true)}
            className="absolute right-2 top-2 rounded p-0.5 text-slate-300 transition hover:text-slate-500"
            aria-label="关闭"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          <div className="flex items-start gap-2">
            <KeyRound className="mt-0.5 h-4 w-4 flex-shrink-0 text-indigo-500" />
            <div>
              <p className="text-xs font-medium text-slate-700">AI 功能还没激活</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                填入激活码即可翻译、润色、诊断。默认码在终端启动日志里。
              </p>
              <button
                onClick={() => setPcOpen(true)}
                className="mt-2 rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-indigo-700"
              >
                输入激活码
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
