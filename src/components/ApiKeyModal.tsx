import { useEffect, useState } from 'react';
import { KeyRound, Loader2, X, ShieldCheck, ExternalLink, Eye, EyeOff } from 'lucide-react';
import { AIError, verifyApiKey } from '@/utils/ai';

interface Props {
  open: boolean;
  current: string;
  onClose: () => void;
  onSaved: (key: string) => void;
}

export default function ApiKeyModal({ open, current, onClose, onSaved }: Props) {
  const [key, setKey] = useState(current);
  const [reveal, setReveal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (open) {
      setKey(current);
      setError('');
      setOk(false);
      setReveal(false);
    }
    // 只在打开时重置，避免输入过程中被外部状态覆盖
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const handleVerify = async () => {
    const value = key.trim();
    if (!value) {
      setError('请输入 API Key');
      return;
    }
    setLoading(true);
    setError('');
    setOk(false);
    try {
      await verifyApiKey(value);
      setOk(true);
      onSaved(value);
    } catch (err) {
      setError(err instanceof AIError ? err.message : (err as Error).message || '验证失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm print:hidden">
      <div className="animate-pop w-full max-w-md overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-6 py-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-indigo-600" />
            <h3 className="font-bold text-slate-800">DeepSeek API Key</h3>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 transition hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          <p className="text-sm leading-relaxed text-slate-500">
            AI 功能（翻译 / JD 简介 / 润色 / 诊断）由你自己的 DeepSeek Key 驱动，
            请求从浏览器直接发往官方接口，
            <b className="text-slate-600">Key 只存在本机浏览器的 localStorage 里</b>
            ，不会上传到任何服务器。
          </p>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">API Key</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  value={key}
                  type={reveal ? 'text' : 'password'}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(e) => {
                    setKey(e.target.value);
                    setError('');
                    setOk(false);
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                  placeholder="sk-..."
                  className="w-full rounded-lg border border-slate-200 py-2 pl-3 pr-9 font-mono text-sm text-slate-800 outline-none transition placeholder:font-sans placeholder:text-slate-300 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
                />
                <button
                  type="button"
                  onClick={() => setReveal((v) => !v)}
                  aria-label={reveal ? '隐藏' : '显示'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 transition hover:text-slate-600"
                >
                  {reveal ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <button
                onClick={handleVerify}
                disabled={loading}
                className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '验证'}
              </button>
            </div>
          </div>

          <a
            href="https://platform.deepseek.com/api_keys"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline"
          >
            去 DeepSeek 控制台创建 Key
            <ExternalLink className="h-3 w-3" />
          </a>

          {error && <p className="text-xs text-rose-600">{error}</p>}

          {ok && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
              <p className="text-xs leading-relaxed text-emerald-700">
                验证通过，Key 已保存在本机浏览器。现在可以直接使用 AI 功能了。
              </p>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-3.5">
          <button
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-200/60"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
