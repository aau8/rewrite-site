import { MotionConfig, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

const phrases = ["в дипломе", "в ВКР", "в реферате", "в статье", "в диссертации"];

export function HeroTitle() {
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setInterval(() => {
      setIndex((previous) => (previous + 1) % phrases.length);
    }, 3_000);
    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  const active = reducedMotion ? 0 : index;

  return (
    <MotionConfig reducedMotion="user">
      <h1 className="hero-title">
        Устал исправлять ИИ
        <br />
        <span className="sr-only">в дипломе?</span>
        <motion.span
          key={active}
          aria-hidden="true"
          className="hero-title-accent"
          initial={active === 0 ? false : { opacity: 0.6, y: 7 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
        >
          {phrases[active]}?
        </motion.span>
      </h1>
    </MotionConfig>
  );
}
