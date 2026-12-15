"use client";

import { modalPanelVariants, overlayVariants } from "@/lib/motion";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import * as React from "react";
import { createPortal } from "react-dom";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: React.ReactNode;
  closeLabel: string;
  children: React.ReactNode;
  panelClassName?: string;
  contentClassName?: string;
  dialogProps?: React.HTMLAttributes<HTMLDivElement>;
}

export function Modal({
  isOpen,
  onClose,
  title,
  closeLabel,
  children,
  panelClassName,
  contentClassName,
  dialogProps,
}: ModalProps) {
  const [mounted, setMounted] = React.useState(false);
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const previousFocusRef = React.useRef<HTMLElement | null>(null);
  // Create a valid ID from the title for aria-labelledby
  const titleId = `modal-title-${
    typeof title === "string"
      ? title.replace(/\s+/g, "-").toLowerCase()
      : "dialog"
  }`;

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!isOpen) return;

    const previousBodyOverflow = document.body.style.overflow;
    previousFocusRef.current = document.activeElement as HTMLElement;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      previousFocusRef.current?.focus();
    };
  }, [isOpen]);

  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!isOpen || !dialogRef.current) return;

      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key === "Tab") {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])',
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey) {
          if (document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          }
        } else {
          if (document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          ref={dialogRef}
          className="modal-safe-frame fixed inset-0 z-100 flex items-start justify-center md:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          {...dialogProps}
        >
          <motion.div
            key="modal-overlay"
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={onClose}
            className="absolute inset-0 bg-background/78 backdrop-blur-md"
            aria-hidden="true"
          />
          <motion.div
            key="modal-panel"
            variants={modalPanelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className={[
              "modal-surface-panel relative flex w-full flex-col overflow-hidden rounded-lg border border-border/80 text-panel-foreground",
              panelClassName ?? "max-w-2xl",
            ].join(" ")}
          >
            <div className="modal-surface-header flex items-center justify-between border-b border-border/70 px-5 py-5 md:px-6">
              <h2 id={titleId} className="text-xl font-bold text-foreground">
                {title}
              </h2>
              <button
                type="button"
                aria-label={closeLabel}
                onClick={onClose}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-foreground/60 transition-colors hover:bg-surface hover:text-foreground focus-ring"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
            <div
              className={[
                "overflow-y-auto scrollbar-thin overscroll-contain",
                contentClassName ?? "p-8",
              ].join(" ")}
            >
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
