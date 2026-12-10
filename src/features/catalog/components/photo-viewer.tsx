"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import ExportedImage from "next-image-export-optimizer";
import { useTranslations } from "next-intl";
import {
  applyKey,
  CENTRE,
  keyAction,
  originAt,
  pan,
  panKey,
  step,
  swipeStep,
  ZOOM,
  type Origin,
} from "./photo-viewer-state";

// The product page's photo zoom: every photo is a button that opens it large in a modal <dialog>.
// The page's photos stay server-rendered (they are passed in as children); the large photo is
// rendered only while the viewer is open, so nothing extra loads before a tap (LCP budget).
// The native modal dialog makes the page behind it inert and closes on Esc; Tab is kept inside
// it, ← / → / Home / End and a swipe step through the photos, a tap outside the photo closes it.
// A tap on the photo brings it ZOOM times closer at that point (the leather, the stitching): the
// view then follows the mouse, or a dragging finger, or the arrow keys; another tap or Esc zooms
// back out. Only then does the browser fetch the largest variant (sizes grows with the zoom).

/** The photo's unscaled box on screen (its layout box: the zoom is a transform). */
function layoutBox(img: HTMLImageElement) {
  const parent = img.offsetParent?.getBoundingClientRect();
  return {
    left: (parent?.left ?? 0) + img.offsetLeft,
    top: (parent?.top ?? 0) + img.offsetTop,
    width: img.offsetWidth,
    height: img.offsetHeight,
  };
}

export type ViewerPhoto = { src: string; alt: string };

type ViewerContext = { total: number; open: (index: number, pointer: boolean) => void };

const Context = createContext<ViewerContext | null>(null);

export function PhotoViewer({ photos, children }: { photos: ViewerPhoto[]; children: ReactNode }) {
  const t = useTranslations("ProductPage.viewer");
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const drag = useRef<{ x: number; y: number; origin: Origin; moved: boolean } | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  // The origin outlives the zoom, so zooming back out shrinks towards the same point.
  const [view, setView] = useState<{ zoomed: boolean; origin: Origin }>({ zoomed: false, origin: CENTRE });
  const zoom = view.zoomed ? view.origin : null;
  const setZoom = useCallback(
    (origin: Origin | null) => setView((v) => (origin ? { zoomed: true, origin } : { ...v, zoomed: false })),
    [],
  );
  const total = photos.length;
  // Whether a pointer (mouse, finger) opened the viewer, rather than Enter or Space.
  const byPointer = useRef(false);

  const open = useCallback(
    (i: number, pointer: boolean) => {
      byPointer.current = pointer;
      setZoom(null);
      setIndex(i);
    },
    [setZoom],
  );
  const context = useMemo(() => ({ total, open }), [total, open]);
  const close = () => dialog.current?.close();
  const go = (delta: number) => {
    setZoom(null);
    setIndex((i) => (i === null ? i : step(i, delta, total)));
  };

  const isOpen = index !== null;
  useEffect(() => {
    const el = dialog.current;
    if (!isOpen || !el || el.open) return;
    el.showModal();
    // Start on «close», as before the zoom button was added in front of it.
    el.querySelector<HTMLElement>("[data-initial-focus]")?.focus();
    // The page behind must not scroll under the viewer.
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = overflow;
    };
  }, [isOpen]);

  const onKeyDown = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (index === null) return;
    if (e.key === "Tab") {
      // Keep focus inside the viewer: wrap from the last control to the first and back.
      const focusable = [...e.currentTarget.querySelectorAll<HTMLElement>("button")];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
      return;
    }
    if (zoom) {
      // Zoomed in: the arrows look round the photo instead of stepping to the next one.
      const next = panKey(zoom, e.key);
      if (next) {
        e.preventDefault();
        setZoom(next);
      } else if (e.key === "-") setZoom(null);
      return;
    }
    if (e.key === "+" || e.key === "=") {
      setZoom(CENTRE);
      return;
    }
    const action = keyAction(e.key);
    if (!action || total < 2) return;
    e.preventDefault();
    setIndex(applyKey(action, index, total));
  };

  const onPhotoPointerDown = (e: PointerEvent<HTMLImageElement>) => {
    drag.current = { x: e.clientX, y: e.clientY, origin: zoom ?? CENTRE, moved: false };
    if (zoom && e.pointerType !== "mouse") {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // a pointer the browser no longer tracks: the drag still works without capture
      }
    }
  };
  const onPhotoPointerMove = (e: PointerEvent<HTMLImageElement>) => {
    if (!zoom) return;
    if (e.pointerType === "mouse") {
      setZoom(originAt(e.clientX, e.clientY, layoutBox(e.currentTarget)));
      return;
    }
    const start = drag.current;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.hypot(dx, dy) > 8) start.moved = true;
    setZoom(pan(start.origin, dx, dy, layoutBox(e.currentTarget)));
  };
  const onPhotoClick = (e: MouseEvent<HTMLImageElement>) => {
    const moved = drag.current?.moved;
    drag.current = null;
    if (moved) return; // the end of a drag round the zoomed photo, not a tap
    setZoom(zoom ? null : originAt(e.clientX, e.clientY, layoutBox(e.currentTarget)));
  };

  const photo = index === null ? undefined : photos[index];
  const control =
    "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-ink/60 text-white hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

  return (
    <Context.Provider value={context}>
      {children}
      <dialog
        ref={dialog}
        data-testid="photo-viewer"
        aria-label={t("dialog")}
        onClose={() => {
          setZoom(null);
          setIndex(null);
          // The dialog has handed focus back to the photo that opened it. After the arrow keys the
          // browser would ring it; opened with a pointer, it gets focus back without the ring.
          // Opened from the keyboard, the ring stays: it shows a keyboard user where they are.
          const back = document.activeElement;
          if (byPointer.current && back instanceof HTMLElement && back !== document.body) {
            back.blur();
            back.focus({ preventScroll: true, focusVisible: false });
          }
        }}
        // Esc zooms back out first, and closes the viewer from the whole photo.
        onCancel={(e) => {
          if (!zoom) return;
          e.preventDefault();
          setZoom(null);
        }}
        onKeyDown={onKeyDown}
        // A click on the dialog itself (the dark area round the photo) closes the viewer.
        onClick={(e) => e.target === e.currentTarget && close()}
        onTouchStart={(e) => {
          const p = e.touches[0];
          touch.current = p ? { x: p.clientX, y: p.clientY } : null;
        }}
        onTouchEnd={(e) => {
          const start = touch.current;
          const p = e.changedTouches[0];
          touch.current = null;
          if (!start || !p || total < 2 || zoom) return;
          const delta = swipeStep(p.clientX - start.x, p.clientY - start.y);
          if (delta !== 0) go(delta);
        }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-dvw max-w-none bg-ink/95 p-0 text-white open:flex open:flex-col backdrop:bg-ink/60"
      >
        {photo && index !== null && (
          <>
            <div className="flex items-center justify-between gap-4 p-3">
              <p data-testid="photo-viewer-position" aria-live="polite" className="pl-2 text-sm tabular-nums">
                {t("position", { n: index + 1, total })}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-label={t("zoom")}
                  aria-pressed={zoom !== null}
                  onClick={() => setZoom(zoom ? null : CENTRE)}
                  className={`${control} aria-pressed:bg-white aria-pressed:text-ink`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="size-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                  >
                    <circle cx="10.5" cy="10.5" r="6.5" />
                    <path d="M15.5 15.5L20 20M8 10.5h5" strokeLinecap="round" />
                    {!zoom && <path d="M10.5 8v5" strokeLinecap="round" />}
                  </svg>
                </button>
                <button type="button" data-initial-focus aria-label={t("close")} onClick={close} className={control}>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="size-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                  >
                    <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            </div>
            <div
              className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden md:px-20"
              onClick={(e) => e.target === e.currentTarget && close()}
            >
              {total > 1 && (
                <button
                  type="button"
                  aria-label={t("previous")}
                  onClick={() => go(-1)}
                  className={`${control} absolute top-1/2 left-2 z-10 -translate-y-1/2 md:left-4`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="size-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                  >
                    <path d="M15 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              )}
              <div
                className="relative flex h-full min-w-0 flex-1 items-center justify-center"
                onClick={(e) => e.target === e.currentTarget && close()}
              >
                <ExportedImage
                  key={photo.src}
                  src={photo.src}
                  alt={photo.alt}
                  width={1200}
                  height={800}
                  loading="eager"
                  // Zoomed in, the browser picks a variant big enough for the closer look.
                  sizes={zoom ? `${ZOOM * 100}vw` : "100vw"}
                  onClick={onPhotoClick}
                  onPointerDown={onPhotoPointerDown}
                  onPointerMove={onPhotoPointerMove}
                  style={{
                    transform: zoom ? `scale(${ZOOM})` : undefined,
                    transformOrigin: `${view.origin.x}% ${view.origin.y}%`,
                    touchAction: zoom ? "none" : "pan-y",
                  }}
                  className={`h-auto max-h-full w-auto max-w-full object-contain transition-transform duration-200 select-none motion-reduce:transition-none ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}
                  draggable={false}
                />
              </div>
              {total > 1 && (
                <button
                  type="button"
                  aria-label={t("next")}
                  onClick={() => go(1)}
                  className={`${control} absolute top-1/2 right-2 z-10 -translate-y-1/2 md:right-4`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="size-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                  >
                    <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              )}
            </div>
            <p className="pointer-events-none px-4 py-3 text-center text-xs text-white/70">
              {zoom ? t("zoomedHint") : t("zoomHint")}
            </p>
          </>
        )}
      </dialog>
    </Context.Provider>
  );
}

/** One page photo as a button that opens the viewer on it. */
export function PhotoViewerTrigger({ index, children }: { index: number; children: ReactNode }) {
  const t = useTranslations("ProductPage.viewer");
  const viewer = useContext(Context);
  if (!viewer) return children;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={t("open", { n: index + 1, total: viewer.total })}
      // A click from Enter or Space has detail 0; a mouse click or a tap counts its clicks.
      onClick={(e) => viewer.open(index, e.detail > 0)}
      className="block w-full cursor-zoom-in rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {children}
    </button>
  );
}
