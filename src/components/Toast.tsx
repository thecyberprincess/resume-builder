import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';
export interface ToastItem {
  id: string;
  text: string;
  type: ToastType;
}

const iconOf = {
  success: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
  error: <AlertCircle className="w-4 h-4 text-rose-400" />,
  info: <Info className="w-4 h-4 text-sky-400" />,
};

export default function ToastStack({
  items,
  onClose,
}: {
  items: ToastItem[];
  onClose: (id: string) => void;
}) {
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center gap-2 print:hidden">
      {items.map((t) => (
        <div
          key={t.id}
          className="animate-toast flex items-center gap-2.5 rounded-xl bg-slate-900/95 px-4 py-2.5 text-sm text-white shadow-xl backdrop-blur"
        >
          {iconOf[t.type]}
          <span className="max-w-[420px]">{t.text}</span>
          <button
            onClick={() => onClose(t.id)}
            className="ml-1 text-slate-400 hover:text-white transition"
            aria-label="关闭提示"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
