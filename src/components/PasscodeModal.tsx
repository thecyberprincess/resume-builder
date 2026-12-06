import { useEffect, useState } from 'react';
import { KeyRound, Loader2, X, ShieldCheck } from 'lucide-react';
import { verifyPasscode } from '@/utils/api';

interface Props {
  open: boolean;
  current: string;
  remaining: number | null;
  onClose: () => void;
  onSaved: (code: string, remaining: number) => void;
}

export default function PasscodeModal({ open, current, remaining, onClose, onSaved }: Props) {
  const [code, setCode] = useState(current);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState<{ remaining: number; total: number } | null>(null);

  useEffect(() => {
    if (open) {
      setCode(current);
      setError('');
      setOk(null);
    }
    // 只在打开时重置；current 变化不应清掉成功提示
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const handleVerify = async () => {
    if (!code.trim()) {
      setError('请输入激活码');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await verifyPasscode(code.trim());
      if (!res.valid) {
        setError('激活码不存在，请检查是否输入有误');
        return;
      }
      setOk({ remaining: res.remaining, total: res.total });
      onSaved(code.trim(), res.remaining);
    } catch (err) {
      setError((err as Error).message || '验证失败');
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
            <h3 className="font-bold text-slate-800">激活码</h3>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 transition hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          <p className="text-sm leading-relaxed text-slate-500">
            AI 功能（翻译 / JD 简介 / 润色 / 诊断）每次调用扣 1 次额度。激活码保存在本地
            <code className="mx-1 rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
              server/passcodes.json
            </code>
            里，可以直接改 <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">total</code> 加次数。
          </p>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">激活码</label>
            <div className="flex gap-2">
              <input
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setError('');
                  setOk(null);
                }}
                onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                placeholder="例如 test001"
                className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                onClick={handleVerify}
                disabled={loading}
                className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : '验证'}
              </button>
            </div>
          </div>

          {error && <p className="text-xs text-rose-600">{error}</p>}

          {ok && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
              <p className="text-xs leading-relaxed text-emerald-700">
                激活成功，剩余 <b>{ok.remaining}</b> / {ok.total} 次。
              </p>
            </div>
          )}

          {remaining !== null && !ok && (
            <p className="text-xs text-slate-400">当前激活码剩余 {remaining} 次</p>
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
