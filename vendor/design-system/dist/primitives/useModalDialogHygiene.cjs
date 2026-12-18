"use client";
'use strict';

Object.defineProperty(exports, '__esModule', { value: true });

var react = require('react');

var activeModalScrollLocks = 0;
var previousBodyOverflow = "";
function acquireBodyScrollLock() {
  if (typeof document === "undefined") return;
  if (activeModalScrollLocks === 0) {
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  activeModalScrollLocks += 1;
}
function releaseBodyScrollLock() {
  if (typeof document === "undefined") return;
  if (activeModalScrollLocks <= 0) return;
  activeModalScrollLocks -= 1;
  if (activeModalScrollLocks === 0) {
    document.body.style.overflow = previousBodyOverflow;
  }
}
var FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])'
].join(", ");
function getActiveDialogRoot(explicitRef) {
  if (explicitRef?.current) return explicitRef.current;
  if (typeof document === "undefined") return null;
  const dialogs = document.querySelectorAll('[role="dialog"]');
  return dialogs.length > 0 ? dialogs[dialogs.length - 1] : null;
}
function getFocusableElements(container) {
  return Array.from(
    container.querySelectorAll(FOCUSABLE_SELECTOR)
  ).filter(
    (el) => !el.hasAttribute("disabled") && el.getAttribute("aria-hidden") !== "true" && el.offsetParent !== null
  );
}
function useModalDialogHygiene(isOpen, onClose, containerRef) {
  const onCloseRef = react.useRef(onClose);
  const triggerElementRef = react.useRef(null);
  react.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  react.useEffect(() => {
    if (!isOpen) return;
    triggerElementRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    acquireBodyScrollLock();
    const rafId = window.requestAnimationFrame(() => {
      const dialogRoot = getActiveDialogRoot(containerRef);
      if (!dialogRoot) return;
      if (document.activeElement instanceof HTMLElement && dialogRoot.contains(document.activeElement)) {
        return;
      }
      const focusables = getFocusableElements(dialogRoot);
      if (focusables.length > 0) {
        focusables[0].focus({ preventScroll: true });
      }
    });
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key === "Tab") {
        const dialogRoot = getActiveDialogRoot(containerRef);
        if (!dialogRoot) return;
        const focusables = getFocusableElements(dialogRoot);
        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (event.shiftKey) {
          if (!active || active === first || !dialogRoot.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !dialogRoot.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
      releaseBodyScrollLock();
      const triggerEl = triggerElementRef.current;
      triggerElementRef.current = null;
      if (triggerEl && typeof triggerEl.focus === "function" && triggerEl.isConnected) {
        window.requestAnimationFrame(() => {
          triggerEl.focus({ preventScroll: true });
        });
      }
    };
  }, [isOpen, containerRef]);
}
var useModalDialogHygiene_default = useModalDialogHygiene;

exports.default = useModalDialogHygiene_default;
exports.useModalDialogHygiene = useModalDialogHygiene;
//# sourceMappingURL=useModalDialogHygiene.cjs.map
//# sourceMappingURL=useModalDialogHygiene.cjs.map