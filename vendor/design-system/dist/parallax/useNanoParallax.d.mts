import { RefObject } from 'react';

/**
 * Zero-re-render GPU parallax driver for Nano Banana 3 multi-plane stages.
 * - Tracks scroll progress `--p` (0..1 across sticky travel) and smoothed pointer
 *   coordinates `--mx`, `--my` (-1..1) via requestAnimationFrame.
 * - Automatically pauses all rAF work when scrolled offscreen via IntersectionObserver.
 * - Gates 3D pointer parallax strictly behind `matchMedia('(hover: hover) and (pointer: fine)')`.
 */
declare function useNanoParallax(trackRef: RefObject<HTMLElement | null>, stageRef: RefObject<HTMLElement | null>): void;

export { useNanoParallax };
