const JITSI_SCRIPT_ID = 'jitsi-external-api';
const JITSI_SCRIPT_SRC = 'https://meet.jit.si/external_api.js';

let scriptPromise: Promise<void> | null = null;

export const DISPLAY_NAME_STORAGE_KEY = 'futures-room-display-name';
export const USE_JITSI_IFRAME_EMBED = false;

export type JitsiExternalApiInstance = {
  dispose: () => void;
};

declare global {
  interface Window {
    JitsiMeetExternalAPI?: new (domain: string, options: Record<string, unknown>) => JitsiExternalApiInstance;
  }
}

function getExistingScriptState(): 'ready' | 'loading' | 'missing' {
  const existing = document.getElementById(JITSI_SCRIPT_ID) as HTMLScriptElement | null;
  if (!existing) {
    return 'missing';
  }

  return existing.dataset.loaded === 'true' ? 'ready' : 'loading';
}

export function loadJitsiScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window is not available.'));
  }

  if (window.JitsiMeetExternalAPI) {
    return Promise.resolve();
  }

  if (scriptPromise) {
    return scriptPromise;
  }

  const scriptState = getExistingScriptState();
  if (scriptState === 'ready') {
    return Promise.resolve();
  }

  scriptPromise = new Promise<void>((resolve, reject) => {
    const maybeExisting = document.getElementById(JITSI_SCRIPT_ID) as HTMLScriptElement | null;
    const script =
      maybeExisting ??
      Object.assign(document.createElement('script'), {
        id: JITSI_SCRIPT_ID,
        src: JITSI_SCRIPT_SRC,
        async: true,
        referrerPolicy: 'origin'
      });

    const onLoad = () => {
      script.dataset.loaded = 'true';
      cleanup();
      if (window.JitsiMeetExternalAPI) {
        resolve();
      } else {
        scriptPromise = null;
        reject(new Error('Jitsi API was not attached to window.'));
      }
    };

    const onError = () => {
      cleanup();
      scriptPromise = null;
      reject(new Error('Failed to load Jitsi script.'));
    };

    const cleanup = () => {
      script.removeEventListener('load', onLoad);
      script.removeEventListener('error', onError);
    };

    script.addEventListener('load', onLoad);
    script.addEventListener('error', onError);

    if (!maybeExisting) {
      document.head.appendChild(script);
    }
  });

  return scriptPromise;
}
