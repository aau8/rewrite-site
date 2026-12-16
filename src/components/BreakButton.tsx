import { MotionConfig, motion } from "framer-motion";
import { Hammer } from "lucide-react";
import { useState } from "react";
import { useMedia } from "react-use";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const MotionButton = motion.create(Button);

const cracks = [
  "M 72 0 L 81 19 L 68 33",
  "M 68 33 L 105 27 L 123 48 L 118 68",
  "M 105 27 L 134 14 L 145 0",
  "M 123 48 L 159 38 L 184 55 L 226 44",
  "M 184 55 L 176 69 L 199 88",
];

export function BreakButton() {
  const [hits, setHits] = useState(0);
  const reducedMotion = useMedia("(prefers-reduced-motion: reduce)", false);
  const broken = hits === cracks.length;
  const impact = hits ? (hits % 2 ? -1 : 1) : 0;

  return (
    <Card
      className="block rounded-[0.85rem] border-0 bg-primary p-[clamp(1.25rem,3vw,2rem)] text-primary-foreground shadow-none"
      role="complementary"
      aria-labelledby="game-title"
    >
      <h2
        id="game-title"
        className="text-[clamp(1.7rem,3vw,2.45rem)] leading-none font-[850] tracking-[-0.06em]"
      >
        Поддержи запуск
      </h2>
      <p className="mt-[0.85rem] mb-[1.35rem] text-[0.95rem] leading-[1.55] text-[#d3d1c6]">
        Онлайн-сервис ещё в разработке. А эту кнопку уже можно сломать.
      </p>
      <MotionConfig reducedMotion="user">
        <MotionButton
          type="button"
          size="xl"
          variant="accent"
          className="group relative isolate min-h-[3.25rem] overflow-hidden rounded-[0.5rem] text-left font-[850] focus-visible:outline-primary-foreground aria-disabled:cursor-default aria-disabled:border-[#d8b632] aria-disabled:bg-[#d8b632]"
          aria-disabled={broken}
          initial={false}
          animate={reducedMotion ? {} : { rotate: broken ? -4 : impact, scale: broken ? 0.96 : 1 }}
          transition={{ type: "spring", stiffness: 430, damping: 16 }}
          onClick={() => setHits((count) => Math.min(count + 1, cracks.length))}
        >
          Сломай кнопку
          <Hammer
            size={22}
            className="motion-safe:group-hover:group-not-aria-disabled:-rotate-[17deg]"
            aria-hidden="true"
          />
          <svg
            className="pointer-events-none absolute inset-0 -z-10 size-full fill-none stroke-[#8d5b08] [stroke-width:1.5px]"
            viewBox="0 0 226 88"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {cracks.slice(0, hits).map((crack) => (
              <motion.path
                key={crack}
                d={crack}
                initial={reducedMotion ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: reducedMotion ? 0 : 0.22 }}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
        </MotionButton>
      </MotionConfig>
      <p
        className="mt-[0.9rem] min-h-[1.4em] font-mono text-[0.76rem] leading-[1.4] font-bold text-accent"
        role="status"
      >
        {broken
          ? "Спасибо за поддержку!"
          : hits > 0 && (
              <span className="sr-only">
                Удар {hits} из {cracks.length}
              </span>
            )}
      </p>
    </Card>
  );
}
