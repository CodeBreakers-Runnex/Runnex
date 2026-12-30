import { useEffect, useRef } from "react";

type ScreenWakeLockSentinel = {
  release: () => Promise<void>;
};

type NavigatorWithWakeLock = Navigator & {
  wakeLock?: {
    request: (type: "screen") => Promise<ScreenWakeLockSentinel>;
  };
};

// Mantém a tela acesa (PWA) enquanto `active` for true, para o celular não
// apagar/pausar o app no meio da corrida.
export function useWakeLock(active: boolean) {
  const wakeLockRef = useRef<ScreenWakeLockSentinel | null>(null);

  useEffect(() => {
    const requestWakeLock = async () => {
      try {
        const navigatorWithWakeLock = navigator as NavigatorWithWakeLock;
        if (navigatorWithWakeLock.wakeLock) {
          wakeLockRef.current = await navigatorWithWakeLock.wakeLock.request("screen");
        }
      } catch (err) {
        console.error(`Wake Lock error: ${err}`);
      }
    };

    const releaseWakeLock = () => {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().then(() => {
          wakeLockRef.current = null;
        });
      }
    };

    if (active) {
      requestWakeLock();
    } else {
      releaseWakeLock();
    }

    return () => releaseWakeLock();
  }, [active]);
}
