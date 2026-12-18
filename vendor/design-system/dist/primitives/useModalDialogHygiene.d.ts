import React from 'react';

/**
 * @deprecated Prefer native `<dialog>` (`showModal()`, `closedby="any"`, and
 * `overscroll-behavior: contain` via `<ModalDialogShell />`) to avoid root
 * `document.body.style.overflow = 'hidden'` layout shift and sticky disruption.
 * Retained as a backwards-compatible export for legacy custom overlays.
 */
declare function useModalDialogHygiene(isOpen: boolean, onClose: () => void, containerRef?: React.RefObject<HTMLElement | null>): void;

export { useModalDialogHygiene as default, useModalDialogHygiene };
