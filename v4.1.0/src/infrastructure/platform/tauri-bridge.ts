import { invoke } from '@tauri-apps/api/core';

export function isTauriRuntime(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__)
  );
}

export function isMobileRuntime(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

export function isDesktopRuntime(): boolean {
  return isTauriRuntime() && !isMobileRuntime();
}

export async function openExternalUrl(url: string): Promise<void> {
  if (isTauriRuntime()) {
    try {
      const { openUrl } = await import('@tauri-apps/plugin-opener');
      await openUrl(url);
      return;
    } catch {
      // fall through to window.open
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export async function toggleFullscreen(): Promise<boolean> {
  if (isDesktopRuntime()) {
    try {
      return await invoke<boolean>('toggle_fullscreen');
    } catch {
      // fallback to window API
      try {
        const { getCurrentWindow } = await import('@tauri-apps/api/window');
        const win = getCurrentWindow();
        const cur = await win.isFullscreen();
        await win.setFullscreen(!cur);
        return !cur;
      } catch {
        return false;
      }
    }
  }

  if (typeof document === 'undefined') return false;
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen?.();
      return Boolean(document.fullscreenElement);
    } else {
      await document.exitFullscreen?.();
      return Boolean(document.fullscreenElement);
    }
  } catch {
    return false;
  }
}

export async function getFullscreenState(): Promise<boolean> {
  if (isDesktopRuntime()) {
    try {
      return await invoke<boolean>('is_fullscreen');
    } catch {
      return false;
    }
  }
  if (typeof document === 'undefined') return false;
  return Boolean(document.fullscreenElement);
}

/**
 * Aggressively surfaces Daymark above other windows — including fullscreen apps —
 * when a Smart Focus Timer finishes.
 */
export async function bringWindowToFrontUrgent(pinOnTop = true): Promise<void> {
  if (!isTauriRuntime()) {
    try {
      window.focus();
    } catch {
      // ignore
    }
    return;
  }
  if (isMobileRuntime()) return;

  try {
    await invoke('bring_to_front_urgent', { pinOnTop });
    return;
  } catch {
    // Fallback to Tauri window API if native command unavailable
  }

  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    const win = getCurrentWindow();
    await win.show();
    await win.unminimize();
    await win.setAlwaysOnTop(true);
    await win.setFocus();
    if (!pinOnTop) {
      window.setTimeout(() => {
        void win.setAlwaysOnTop(false).catch(() => {});
      }, 1200);
    }
  } catch {
    // non-fatal
  }
}

export async function bringWindowToFront(): Promise<void> {
  return bringWindowToFrontUrgent(true);
}

export async function releaseUrgentTopmost(): Promise<void> {
  if (!isDesktopRuntime()) return;
  try {
    await invoke('release_urgent_topmost');
  } catch {
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      await getCurrentWindow().setAlwaysOnTop(false);
    } catch {
      // ignore
    }
  }
}

export async function scheduleFocusAlarm(
  remainingMs: number,
  bringToFront: boolean
): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await invoke('schedule_focus_alarm', {
      remainingMs: Math.max(0, Math.round(remainingMs)),
      bringToFront,
    });
  } catch {
    // non-fatal
  }
}

export async function cancelFocusAlarm(): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await invoke('cancel_focus_alarm');
  } catch {
    // non-fatal
  }
}

export async function listenFocusAlarmComplete(handler: () => void): Promise<() => void> {
  if (!isTauriRuntime()) return () => {};
  try {
    const { listen } = await import('@tauri-apps/api/event');
    const unlisten = await listen('daymark://focus-timer-complete', () => {
      handler();
    });
    return unlisten;
  } catch {
    return () => {};
  }
}

export async function invokeCommand<T>(
  cmd: string,
  args?: Record<string, unknown>
): Promise<T> {
  return invoke<T>(cmd, args);
}
