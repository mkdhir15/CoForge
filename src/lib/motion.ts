import type { Transition, Variants } from 'framer-motion'

export const SAAS_EASE = [0.22, 1, 0.36, 1] as const

export const saasTransition: Transition = {
  duration: 0.35,
  ease: SAAS_EASE,
}

export const springCardPhysics: Transition = {
  type: 'spring',
  stiffness: 320,
  damping: 25,
}

export const fadeUpVariants: Variants = {
  hidden: { opacity: 1, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: saasTransition,
  },
}

export const staggerContainerVariants: Variants = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
}

export const modalSpringVariants: Variants = {
  hidden: { opacity: 0, scale: 0.94, y: 10 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: springCardPhysics,
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 6,
    transition: { duration: 0.16, ease: SAAS_EASE },
  },
}
