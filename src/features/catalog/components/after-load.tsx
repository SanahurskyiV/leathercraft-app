"use client";

import { useSyncExternalStore, type ReactNode } from "react";

// Renders its children only once the page has loaded and painted (ADR-0005, product photo strip).
// Until then it renders the fallback: on the product page, the photo's frame in its average colour.
// In the phone strip the browser fetches every lazy photo at once (they are all within its
// lazy-loading distance), and they took the bandwidth the main photo needs for the first paint
// (LCP budget). The main photo is painted again when the page hydrates, so "loaded" waits for the
// load event, two frames (the hydrated page is on screen) and then an idle moment.

let ready = false;

function subscribe(onChange: () => void) {
  let cancelled = false;
  const done = () => {
    ready = true;
    if (!cancelled) onChange();
  };
  const idle = () =>
    "requestIdleCallback" in window ? requestIdleCallback(done, { timeout: 1000 }) : setTimeout(done, 200);
  // Two frames, or half a second where frames are not drawn (a tab in the background).
  const arm = () => {
    let armed = false;
    const next = () => {
      if (armed) return;
      armed = true;
      idle();
    };
    requestAnimationFrame(() => requestAnimationFrame(next));
    setTimeout(next, 500);
  };
  if (document.readyState === "complete") arm();
  else window.addEventListener("load", arm, { once: true });
  return () => {
    cancelled = true;
    window.removeEventListener("load", arm);
  };
}

const isLoaded = () => ready;

export function AfterLoad({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  // The server (and the first render after hydration) has not loaded yet.
  const loaded = useSyncExternalStore(subscribe, isLoaded, () => false);
  return loaded ? children : fallback;
}
