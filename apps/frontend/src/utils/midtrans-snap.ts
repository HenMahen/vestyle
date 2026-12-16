export interface MidtransSnapCallbacks {
  onSuccess?: (result: unknown) => void;
  onPending?: (result: unknown) => void;
  onError?: (result: unknown) => void;
  onClose?: () => void;
}

declare global {
  interface Window {
    snap?: {
      pay: (snapToken: string, options?: MidtransSnapCallbacks) => void;
    };
  }
}

let snapScriptPromise: Promise<void> | null = null;
let loadedKey = '';

export function loadMidtransSnapScript(
  clientKey: string,
  isProduction: boolean,
): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window is not available.'));
  }

  if (window.snap && loadedKey === clientKey) {
    return Promise.resolve();
  }

  if (snapScriptPromise && loadedKey === clientKey) {
    return snapScriptPromise;
  }

  const existing = document.getElementById('midtrans-snap-script');
  if (existing) {
    existing.remove();
  }

  loadedKey = clientKey;
  snapScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.id = 'midtrans-snap-script';
    script.src = isProduction
      ? 'https://app.midtrans.com/snap/snap.js'
      : 'https://app.sandbox.midtrans.com/snap/snap.js';
    script.setAttribute('data-client-key', clientKey);
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      snapScriptPromise = null;
      reject(new Error('Failed to load Midtrans Snap payment widget.'));
    };
    document.body.appendChild(script);
  });

  return snapScriptPromise;
}

export async function openMidtransSnapPopup(params: {
  token: string;
  redirectUrl: string;
  clientKey: string;
  isProduction: boolean;
  callbacks: MidtransSnapCallbacks;
}): Promise<void> {
  try {
    await loadMidtransSnapScript(params.clientKey, params.isProduction);
    if (window.snap) {
      window.snap.pay(params.token, params.callbacks);
      return;
    }
  } catch {
    // Fall back to hosted Snap URL if script blocked by browser extension
  }

  if (params.redirectUrl) {
    window.open(params.redirectUrl, '_blank', 'noopener,noreferrer');
    params.callbacks.onPending?.({});
  } else {
    throw new Error('Unable to open Midtrans payment page.');
  }
}
