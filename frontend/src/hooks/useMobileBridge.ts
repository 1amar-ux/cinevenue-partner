import { useEffect, useState } from 'react';

type BackHandler = () => boolean;
const backHandlers: BackHandler[] = [];

/**
 * Registers an Android hardware/browser back button handler (LIFO priority).
 * Returns true in handler if the back action was consumed (e.g., closed modal/drawer).
 */
export function registerBackHandler(handler: BackHandler): () => void {
  backHandlers.push(handler);
  return () => {
    const idx = backHandlers.lastIndexOf(handler);
    if (idx >= 0) backHandlers.splice(idx, 1);
  };
}

export function useMobileBridge() {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // VisualViewport tracking for soft keyboard & dynamic iOS/Android height
    const syncViewport = () => {
      const vv = window.visualViewport;
      const height = vv ? vv.height : window.innerHeight;
      document.documentElement.style.setProperty('--vvh', `${height}px`);
      const keyboardVisible = vv ? window.innerHeight - vv.height > 140 : false;
      setIsKeyboardOpen(keyboardVisible);
      document.documentElement.classList.toggle('keyboard-open', keyboardVisible);
    };

    syncViewport();
    window.visualViewport?.addEventListener('resize', syncViewport);
    window.visualViewport?.addEventListener('scroll', syncViewport);
    window.addEventListener('resize', syncViewport);

    // Hardware / browser back button integration
    const handlePopState = () => {
      for (let i = backHandlers.length - 1; i >= 0; i--) {
        try {
          if (backHandlers[i]()) {
            // Re-push history sentinel so next back press stays inside SPA when consumed
            window.history.pushState({ cinevenueNav: true }, '');
            return;
          }
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.visualViewport?.removeEventListener('resize', syncViewport);
      window.visualViewport?.removeEventListener('scroll', syncViewport);
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  return { isOnline, isKeyboardOpen };
}
