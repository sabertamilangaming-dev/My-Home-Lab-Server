import { useEffect } from 'react';

export function useKeyboardShortcut(
  keys: string[],
  callback: () => void,
  options?: { preventDefault?: boolean; enabled?: boolean }
): void {
  useEffect(() => {
    if (options?.enabled === false) return;

    const handler = (e: KeyboardEvent) => {
      const match = keys.every((key) => {
        switch (key.toLowerCase()) {
          case 'ctrl':
            return e.ctrlKey || e.metaKey;
          case 'shift':
            return e.shiftKey;
          case 'alt':
            return e.altKey;
          default:
            return e.key.toLowerCase() === key.toLowerCase();
        }
      });
      if (match) {
        if (options?.preventDefault !== false) e.preventDefault();
        callback();
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [keys, callback, options?.preventDefault, options?.enabled]);
}
