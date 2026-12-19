"use client";
'use strict';

var react = require('react');

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
function useNanoParallax(trackRef, stageRef) {
  react.useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!track || !stage) return;
    const searchParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const rawQaProgress = searchParams?.get("p");
    const qaLockedProgress = rawQaProgress !== null && rawQaProgress !== "" && Number.isFinite(Number(rawQaProgress)) ? clamp(Number(rawQaProgress), 0, 1) : null;
    const qaScreenshotMode = searchParams?.get("screenshot") === "1";
    const qaReducedMotion = searchParams?.get("reducedMotion") === "1";
    const reducedMotionMql = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );
    const finePointerMql = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    );
    let prefersReducedMotion = reducedMotionMql.matches || qaReducedMotion;
    let hasFinePointer = finePointerMql.matches;
    let isInViewport = true;
    let targetP = qaLockedProgress ?? 0;
    let currentP = targetP;
    let targetMx = 0;
    let targetMy = 0;
    let currentMx = 0;
    let currentMy = 0;
    let rafId = null;
    if (qaLockedProgress !== null) {
      stage.dataset.qaLockedProgress = qaLockedProgress.toFixed(4);
    } else {
      delete stage.dataset.qaLockedProgress;
    }
    const computeScrollTarget = () => {
      if (qaLockedProgress !== null) {
        targetP = qaLockedProgress;
        return;
      }
      const rect = track.getBoundingClientRect();
      const travel = rect.height > window.innerHeight ? rect.height - window.innerHeight : Math.max(1, rect.height);
      targetP = clamp(-rect.top / travel, 0, 1);
    };
    const writeVariables = (p, mx, my) => {
      stage.style.setProperty("--p", p.toFixed(4));
      stage.style.setProperty("--mx", mx.toFixed(4));
      stage.style.setProperty("--my", my.toFixed(4));
    };
    const stopRaf = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
    const tick = () => {
      if (!isInViewport) {
        rafId = null;
        return;
      }
      if (prefersReducedMotion || qaScreenshotMode || qaLockedProgress !== null) {
        currentP = targetP;
        currentMx = 0;
        currentMy = 0;
        writeVariables(currentP, 0, 0);
        rafId = null;
        return;
      }
      currentP += (targetP - currentP) * 0.14;
      currentMx += (targetMx - currentMx) * 0.085;
      currentMy += (targetMy - currentMy) * 0.085;
      writeVariables(currentP, currentMx, currentMy);
      const stillMoving = Math.abs(targetP - currentP) > 4e-4 || Math.abs(targetMx - currentMx) > 6e-4 || Math.abs(targetMy - currentMy) > 6e-4;
      if (stillMoving) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        writeVariables(targetP, targetMx, targetMy);
        rafId = null;
      }
    };
    const scheduleTick = () => {
      if (!isInViewport) return;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    const onScrollOrResize = () => {
      if (!isInViewport) return;
      computeScrollTarget();
      scheduleTick();
    };
    const onPointerMove = (e) => {
      if (!isInViewport || prefersReducedMotion || !hasFinePointer) return;
      if (e.pointerType && e.pointerType !== "mouse") return;
      const nx = e.clientX / Math.max(1, window.innerWidth) * 2 - 1;
      const ny = e.clientY / Math.max(1, window.innerHeight) * 2 - 1;
      targetMx = clamp(nx, -1, 1);
      targetMy = clamp(ny, -1, 1);
      scheduleTick();
    };
    const observer = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isInViewport = entry.isIntersecting;
        if (isInViewport) {
          computeScrollTarget();
          scheduleTick();
        } else {
          stopRaf();
        }
      },
      { rootMargin: "120px 0px 120px 0px" }
    ) : null;
    observer?.observe(track);
    let pointerListening = false;
    const syncPointerListener = () => {
      const shouldListen = hasFinePointer && !prefersReducedMotion;
      if (shouldListen && !pointerListening) {
        window.addEventListener("pointermove", onPointerMove, {
          passive: true
        });
        pointerListening = true;
      } else if (!shouldListen && pointerListening) {
        window.removeEventListener("pointermove", onPointerMove);
        pointerListening = false;
      }
    };
    const onMediaChange = () => {
      prefersReducedMotion = reducedMotionMql.matches || qaReducedMotion;
      hasFinePointer = finePointerMql.matches;
      syncPointerListener();
      if (!hasFinePointer || prefersReducedMotion) {
        targetMx = 0;
        targetMy = 0;
        currentMx = 0;
        currentMy = 0;
        writeVariables(currentP, 0, 0);
      }
    };
    reducedMotionMql.addEventListener?.("change", onMediaChange);
    finePointerMql.addEventListener?.("change", onMediaChange);
    computeScrollTarget();
    currentP = targetP;
    writeVariables(currentP, 0, 0);
    let screenshotCancelled = false;
    if (qaScreenshotMode) {
      const imgs = Array.from(stage.querySelectorAll("img"));
      const waitImages = Promise.all(
        imgs.map((img) => {
          if (img.complete && img.naturalWidth > 0) return Promise.resolve();
          return new Promise((resolve) => {
            const done = () => resolve();
            img.addEventListener("load", done, { once: true });
            img.addEventListener("error", done, { once: true });
            window.setTimeout(done, 2500);
          });
        })
      );
      const waitFonts = typeof document !== "undefined" && document.fonts?.ready ? document.fonts.ready.catch(() => void 0) : Promise.resolve();
      Promise.all([waitImages, waitFonts]).then(() => {
        if (screenshotCancelled) return;
        window.requestAnimationFrame(() => {
          if (screenshotCancelled) return;
          window.requestAnimationFrame(() => {
            if (screenshotCancelled) return;
            stage.dataset.screenshotReady = "true";
            if (typeof document !== "undefined" && document.body && !document.body.id) {
              document.body.id = "screenshot-ready";
            }
          });
        });
      });
    }
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });
    syncPointerListener();
    return () => {
      screenshotCancelled = true;
      observer?.disconnect();
      reducedMotionMql.removeEventListener?.("change", onMediaChange);
      finePointerMql.removeEventListener?.("change", onMediaChange);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
      if (pointerListening) {
        window.removeEventListener("pointermove", onPointerMove);
      }
      stopRaf();
    };
  }, [trackRef, stageRef]);
}

exports.useNanoParallax = useNanoParallax;
//# sourceMappingURL=chunk-HBBT2WL2.cjs.map
