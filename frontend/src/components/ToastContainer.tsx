import { useToastStore } from './toast';

const STYLES: Record<string, { box: string; icon: string }> = {
  success: { box: 'bg-emerald-600', icon: '✓' },
  error: { box: 'bg-red-600', icon: '!' },
  info: { box: 'bg-gray-800', icon: 'i' },
};

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-full max-w-sm flex-col gap-2" role="status">
      {toasts.map((t) => {
        const style = STYLES[t.type];
        return (
          <button
            key={t.id}
            onClick={() => dismiss(t.id)}
            className="pointer-events-auto flex animate-fade-up items-start gap-3 rounded-default p-3 text-left text-sm text-white shadow-lift"
            style={{ background: style.box }}
          >
            <span className="mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full bg-white/25 text-xs font-bold">
              {style.icon}
            </span>
            <span className="flex-1 break-words">{t.message}</span>
          </button>
        );
      })}
    </div>
  );
}