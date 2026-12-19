"use client";
import { useRef, useEffect } from 'react';

function useNativeDialog(dialogRef, { open, onClose, disabled = false, onAfterShow }) {
  const onCloseRef = useRef(onClose);
  const onAfterShowRef = useRef(onAfterShow);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    onAfterShowRef.current = onAfterShow;
  }, [onAfterShow]);
  useEffect(() => {
    if (disabled) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
      if (onAfterShowRef.current) {
        window.requestAnimationFrame(() => {
          onAfterShowRef.current?.();
        });
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [dialogRef, disabled, open]);
  useEffect(() => {
    if (disabled) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = "";
      onCloseRef.current();
    };
    dialog.addEventListener("close", handleClose);
    const needsLightDismissFallback = typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype);
    if (!needsLightDismissFallback) {
      return () => {
        dialog.removeEventListener("close", handleClose);
      };
    }
    let pressedOutside = false;
    const isOutside = (e) => {
      const rect = dialog.getBoundingClientRect();
      return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
    };
    const handlePointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };
    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, [dialogRef, disabled]);
}

export { useNativeDialog };
//# sourceMappingURL=chunk-UZ45AV4P.js.map
