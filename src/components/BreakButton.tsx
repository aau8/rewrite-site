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
      className="game-card block border-0 shadow-none"
      role="complementary"
      aria-labelledby="game-title"
    >
      <h2 id="game-title">Поддержи запуск</h2>
      <p className="game-intro">
        Онлайн-сервис ещё в разработке. А эту кнопку уже можно сломать.
      </p>
      <MotionConfig reducedMotion="user">
        <MotionButton
          type="button"
          size="lg"
          className="break-button"
          aria-disabled={broken}
          initial={false}
          animate={
            reducedMotion
              ? {}
              : { rotate: broken ? -4 : impact, scale: broken ? 0.96 : 1 }
          }
          transition={{ type: "spring", stiffness: 430, damping: 16 }}
          onClick={() => setHits((count) => Math.min(count + 1, cracks.length))}
        >
          Сломай кнопку
          <Hammer size={22} aria-hidden="true" />
          <svg
            className="cracks"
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
      <p className="game-counter" role="status">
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
