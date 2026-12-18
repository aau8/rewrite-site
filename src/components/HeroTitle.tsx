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

const phrases = [
  "в курсовой",
  "в дипломе",
  "в ВКР",
  "в реферате",
  "в статье",
  "в диссертации",
];
const initialBadgePercentage = 100;
const badgePercentages = [
  initialBadgePercentage,
  92.25,
  36.73,
  58.4,
  74.62,
  48.08,
  96.31,
  31.9,
  82.51,
];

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

function HeroAiBadge({
  target,
  reducedMotion,
}: {
  target: number;
  reducedMotion: boolean;
}) {
  const value = useMotionValue(initialBadgePercentage);
  const percentage = useTransform(
    value,
    (number) => `${number.toFixed(2).replace(".", ",")}%`,
  );

  useEffect(() => {
    if (reducedMotion) {
      value.set(target);
      return;
    }
    if (value.get() === target) return;

    const playback = animate(value, target, {
      duration: 0.6,
      ease: "easeInOut",
    });
    return () => playback.stop();
  }, [value, target, reducedMotion]);


  return (
    <span
      aria-hidden="true"
      data-hero-content
      data-hero-ai-badge
      className="absolute right-[-0.9em] bottom-[80%] z-10 inline-flex w-max translate-x-[30%] rotate-[15deg] items-center gap-[0.24em] rounded-[0.55em] bg-[#f3e0fa] px-[0.38em] py-[0.24em] text-[0.36em] leading-none font-bold tracking-normal whitespace-nowrap text-[#3d3a40] tabular-nums [-webkit-text-size-adjust:100%] [text-size-adjust:100%]"
    >
      <img
        src={`${import.meta.env.BASE_URL}images/hero-ai-sparkles.svg`}
        alt=""
        className="size-[1.2em] shrink-0"
        width={20}
        height={20}
      />
      <motion.span className="shrink-0">{percentage}</motion.span>
    </span>
  );
}

export function HeroTitle({ effect = "stagger" }: HeroTitleProps) {
  const reducedMotion = useMedia("(prefers-reduced-motion: reduce)", false);
  const [heading, setHeading] = useState({
    index: 0,
    percentage: initialBadgePercentage,
  });

  const [introDone, setIntroDone] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    if (!root.hasAttribute("data-hero-intro")) {
      setIntroDone(true);
      return;
    }
    const observer = new MutationObserver(() => {
      if (!root.hasAttribute("data-hero-intro")) {
        observer.disconnect();
        setIntroDone(true);
      }
    });
    observer.observe(root, { attributes: true, attributeFilter: ["data-hero-intro"] });
    return () => observer.disconnect();
  }, []);

  useInterval(
    () => {
      const sample = Math.random();
      setHeading((previous) => {
        const candidates = badgePercentages.filter(
          (number) => number !== previous.percentage,
        );
        return {
          index: (previous.index + 1) % phrases.length,
          percentage: candidates[Math.floor(sample * candidates.length)]!,
        };
      });
    },
    reducedMotion || !introDone ? null : 3_000,
  );

  const active = reducedMotion ? 0 : heading.index;
  const phrase = `${phrases[active]}?`;
  const targetPercentage = reducedMotion
    ? initialBadgePercentage
    : heading.percentage;

  return (
    <MotionConfig reducedMotion="user">
      <h1 className="text-4xl font-bold tracking-tight md:text-6xl text-center max-[359px]:text-[clamp(1.75rem,10vw,2.25rem)]">
        Устали{" "}
        <span className="inline-block whitespace-nowrap">
          исправлять&nbsp;
          <span className="relative inline-block">
            ИИ
            <HeroAiBadge
              target={targetPercentage}
              reducedMotion={reducedMotion}
            />
          </span>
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
