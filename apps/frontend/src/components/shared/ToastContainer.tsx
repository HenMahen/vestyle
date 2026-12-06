import { useToastStore } from '@/stores/toast.store';

export function ToastContainer() {
  const toasts = useToastStore((state) => state.toasts);
  const dismissToast = useToastStore((state) => state.dismissToast);

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex w-[calc(100%-2.5rem)] max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.tone === 'error' ? 'alert' : 'status'}
          className={`motion-toast-in flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-[13px] shadow-lg ${
            toast.tone === 'error'
              ? 'border-error/30 bg-surface-container-lowest text-error'
              : 'border-transparent bg-primary text-on-primary'
          }`}
        >
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full opacity-80 transition-opacity duration-150 hover:opacity-100"
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
            >
              close
            </span>
          </button>
        </div>
      ))}
    </div>
  );
}
