'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef } from 'react';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

type ScrollEntry = { path: string; y: number };

/**
 * Chrome and WebKit record a history entry's scroll position at the end of
 * the turn that created it. The reset to the top happens in that same turn,
 * so the browser stores 0 and a later Back lands at the top. The position is
 * kept here, per history entry, and put back before paint.
 */
const positions = new Map<string, ScrollEntry>();
let currentKey: string | null = null;
let nativePush: History['pushState'] | null = null;
let nativeReplace: History['replaceState'] | null = null;

function createKey() {
  return Math.random().toString(36).slice(2, 10);
}

function remember(key: string, path: string, y: number) {
  const existing = positions.get(key);
  if (existing) {
    existing.path = path;
    existing.y = y;
    return;
  }
  positions.set(key, { path, y });
}

function withKey(data: unknown, key: string) {
  if (!data || typeof data !== 'object') return data;
  return { ...(data as Record<string, unknown>), __scrollKey: key };
}

function pathFrom(url: string | URL | null | undefined) {
  if (!url) return location.pathname;
  try {
    return new URL(url, location.href).pathname;
  } catch {
    return location.pathname;
  }
}

function patchHistory() {
  const marked = window as Window & { __routeScrollPatched?: boolean };
  if (marked.__routeScrollPatched) return;
  marked.__routeScrollPatched = true;
  nativePush = history.pushState.bind(history);
  nativeReplace = history.replaceState.bind(history);

  history.pushState = function pushState(data, title, url) {
    // The window still shows the page being left.
    if (currentKey) {
      const leaving = positions.get(currentKey);
      if (leaving) leaving.y = window.scrollY;
    }
    const key = createKey();
    remember(key, pathFrom(url), 0);
    currentKey = key;
    return nativePush!(withKey(data, key) as never, title, url);
  };

  history.replaceState = function replaceState(data, title, url) {
    const next = currentKey ? withKey(data, currentKey) : data;
    return nativeReplace!(next as never, title, url);
  };
}

function assignScroll(y: number) {
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  root.style.scrollBehavior = 'auto';
  // Chrome keeps the previous smooth-scroll behavior until layout is read.
  root.getClientRects();
  window.scrollTo(0, y);
  root.scrollTop = y;
  document.body.scrollTop = y;
  root.style.scrollBehavior = previous;
}

export default function RouteScroll() {
  const pathname = usePathname();
  const pop = useRef(false);
  const restoreY = useRef<number | null>(null);
  const ready = useRef(false);

  useEffect(() => {
    patchHistory();
    history.scrollRestoration = 'manual';

    const onPop = (event: PopStateEvent) => {
      pop.current = true;
      const key = (event.state as { __scrollKey?: unknown } | null)?.__scrollKey;
      if (typeof key === 'string' && positions.has(key)) {
        currentKey = key;
        restoreY.current = positions.get(key)!.y;
        return;
      }
      restoreY.current = null;
    };
    const onScroll = () => {
      if (!currentKey) return;
      const entry = positions.get(currentKey);
      // A traversal can scroll while the URL already points at the other page.
      if (!entry || entry.path !== location.pathname) return;
      entry.y = window.scrollY;
    };

    window.addEventListener('popstate', onPop);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useIsoLayoutEffect(() => {
    if (!ready.current) {
      ready.current = true;
      if (!currentKey) {
        const key = createKey();
        remember(key, pathname, window.scrollY);
        currentKey = key;
      }
      const state = history.state as { __NA?: boolean; __scrollKey?: string } | null;
      if (state?.__NA && state.__scrollKey !== currentKey) {
        const y = window.scrollY;
        history.replaceState(withKey(state, currentKey) as never, '');
        if (window.scrollY !== y) assignScroll(y);
      }
      return;
    }

    if (pop.current) {
      pop.current = false;
      if (restoreY.current != null) assignScroll(restoreY.current);
      restoreY.current = null;
      return;
    }

    if (window.location.hash) return;

    const entry = currentKey ? positions.get(currentKey) : undefined;
    if (entry && entry.path !== pathname) {
      const key = createKey();
      remember(key, pathname, 0);
      currentKey = key;
      const state = history.state as { __NA?: boolean } | null;
      if (state?.__NA) history.replaceState(withKey(state, key) as never, '');
    }

    assignScroll(0);
    if (currentKey) {
      const next = positions.get(currentKey);
      if (next && next.path === pathname) next.y = 0;
    }
  }, [pathname]);

  return null;
}
