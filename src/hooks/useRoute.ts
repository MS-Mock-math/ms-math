import { useCallback, useEffect, useState } from 'react';
import type { Tab } from '@/types';
import { parseLocation, tabPath, topicPath, type Route } from '@/lib/links';

const now = (): Route => parseLocation(window.location.pathname, window.location.hash);

/** Bo‘lim yoki mavzu manzil satrida turadi: havola va QR-kod to‘g‘ri joyni ochadi, «orqaga» tugmasi ishlaydi. */
export function useRoute() {
  const [route, setRoute] = useState<Route>(now);

  useEffect(() => {
    const sync = () => setRoute(now());
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  const go = useCallback((url: string, replace = false) => {
    if (url.startsWith('#') && !replace) window.location.hash = url;
    else window.history[replace ? 'replaceState' : 'pushState'](null, '', url);
    setRoute(now());
  }, []);
  const goTab = useCallback((tab: Tab, replace = false) => go(tabPath(tab), replace), [go]);
  const goTopic = useCallback((slug: string) => go(topicPath(slug)), [go]);
  return { ...route, goTab, goTopic };
}
