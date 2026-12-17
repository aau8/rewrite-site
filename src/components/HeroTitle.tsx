import {
  animate,
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useTransform,
  type Variants,
} from "framer-motion";
import { useEffect, useState } from "react";
import { useInterval, useMedia } from "react-use";

const phrases = ["в курсовой", "в дипломе", "в ВКР", "в реферате", "в статье", "в диссертации"];

const effects = {
  slide: {
    initial: { opacity: 0, y: "100%" },
    animate: { opacity: 1, y: "0%" },
    exit: { opacity: 0, y: "-100%" },
  },
  blur: {
    initial: { opacity: 0, filter: "blur(8px)", y: 5 },
    animate: { opacity: 1, filter: "blur(0px)", y: 0 },
    exit: { opacity: 0, filter: "blur(8px)", y: -5 },
  },
  fade: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
  },
  flip: {
    initial: { opacity: 0, rotateX: -90 },
    animate: { opacity: 1, rotateX: 0 },
    exit: { opacity: 0, rotateX: 90 },
  },
  stagger: {
    initial: {},
    animate: {
      transition: { staggerChildren: 0.035 },
    },
    exit: {
      transition: { staggerChildren: 0.02 },
    },
  },
} satisfies Record<string, Variants>;

const characterVariants: Variants = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -14 },
};

type Effect = keyof typeof effects;

interface HeroTitleProps {
  effect?: Effect;
}

function HeroAiBadge({ reducedMotion }: { reducedMotion: boolean }) {
  const progress = useMotionValue(0);
  const rotate = useTransform(progress, [0, 1], [0, 30]);
  const percentage = useTransform(
    progress,
    (value) => `${(value * 92.25).toFixed(2).replace(".", ",")}%`,
  );

  useEffect(() => {
    if (reducedMotion) {
      progress.set(1);
      return;
    }

    const playback = animate(progress, 1, { duration: 1.5, ease: "easeInOut" });
    return () => playback.stop();
  }, [progress, reducedMotion]);

  return (
    <span
      aria-hidden="true"
      data-hero-content
      className="absolute right-[-0.7em] bottom-[calc(100%+1.25em)] z-10 inline-flex text-[0.36em] leading-none md:right-[-1.3em]"
    >
      <motion.span
        className="inline-flex origin-left items-center gap-[0.24em] rounded-[0.55em] bg-[#f3e0fa] px-[0.38em] py-[0.24em] font-bold tracking-normal whitespace-nowrap text-[#3d3a40] tabular-nums"
        style={{ rotate }}
      >
        <img
          src={`${import.meta.env.BASE_URL}images/hero-ai-sparkles.svg`}
          alt=""
          className="size-[1.2em] shrink-0"
          width={20}
          height={20}
        />
        <motion.span className="min-w-[5.55ch] text-right">{percentage}</motion.span>
      </motion.span>
    </span>
  );
}

export function HeroTitle({ effect = "stagger" }: HeroTitleProps) {
  const reducedMotion = useMedia("(prefers-reduced-motion: reduce)", false);
  const [index, setIndex] = useState(0);

  useInterval(
    () => {
      setIndex((previous) => (previous + 1) % phrases.length);
    },
    reducedMotion ? null : 3_000,
  );

  const active = reducedMotion ? 0 : index;
  const phrase = `${phrases[active]}?`;

  return (
    <MotionConfig reducedMotion="user">
      <h1 className="text-4xl font-bold tracking-tight md:text-6xl text-center">
        Устали исправлять{" "}
        <span className="relative inline-block">
          ИИ
          <HeroAiBadge reducedMotion={reducedMotion} />
        </span>
        <br />
        <span className="inline-grid overflow-hidden align-bottom [perspective:500px]">
          <AnimatePresence initial={false} mode="sync">
            <motion.span
              key={active}
              className="col-start-1 row-start-1 inline-block origin-center whitespace-nowrap text-violet-500 will-change-[transform,opacity,filter]"
              variants={effects[effect]}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{
                duration: 0.45,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {effect === "stagger"
                ? Array.from(phrase).map((char, i) => (
                    <motion.span
                      key={i}
                      variants={characterVariants}
                      className="inline-block whitespace-pre"
                      transition={{ duration: 0.3 }}
                    >
                      {char}
                    </motion.span>
                  ))
                : phrase}
            </motion.span>
          </AnimatePresence>
        </span>
      </h1>
    </MotionConfig>
  );
}
