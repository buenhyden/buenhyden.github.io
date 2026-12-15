import { Variants } from "framer-motion";

/**
 * Standard transition for most micro-animations
 * Derived from the V3 Design Spec (150-300ms ease)
 */
export const standardTransition = {
  duration: 0.18,
  ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
};

/**
 * Common entrance variants for staggered lists
 */
export const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
};

export const itemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: standardTransition,
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: standardTransition,
  },
};

/**
 * Overlay / backdrop fade — short, exits faster than it enters
 */
export const overlayVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.15, ease: "easeOut" } },
  exit: { opacity: 0, transition: { duration: 0.12, ease: "easeIn" } },
};

/**
 * Modal panel — arrives from the header direction without zooming content.
 */
export const modalPanelVariants: Variants = {
  hidden: { opacity: 0, y: -8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] },
  },
  exit: {
    opacity: 0,
    y: -5,
    transition: { duration: 0.13, ease: [0.4, 0, 1, 1] },
  },
};

/**
 * Left sidebar (SidebarNav mobile) — slide in from left edge
 */
export const slideFromLeftVariants: Variants = {
  hidden: { x: "-100%", opacity: 0 },
  visible: {
    x: 0,
    opacity: 1,
    transition: { duration: 0.22, ease: [0.4, 0, 0.2, 1] },
  },
  exit: {
    x: "-100%",
    opacity: 0,
    transition: { duration: 0.18, ease: [0.4, 0, 1, 1] },
  },
};

/**
 * Right sidebar (SidebarToc mobile) — slide in from right edge
 */
export const slideFromRightVariants: Variants = {
  hidden: { x: "100%", opacity: 0 },
  visible: {
    x: 0,
    opacity: 1,
    transition: { duration: 0.22, ease: [0.4, 0, 0.2, 1] },
  },
  exit: {
    x: "100%",
    opacity: 0,
    transition: { duration: 0.18, ease: [0.4, 0, 1, 1] },
  },
};

/**
 * Scroll-reveal entrance — content fades up as it enters the viewport.
 * Used with whileInView + viewport={{ once: true, amount: 0.1 }}.
 * MotionConfig reducedMotion="user" automatically short-circuits this.
 */
export const scrollRevealVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.4, 0, 0.2, 1] },
  },
};
