"use client";

import { motion } from "motion/react";
import { useState, type ReactNode } from "react";

import { motionTokens } from "@sahm/brand/motion";

import { Button } from "@/common/components/ui/button";
import { useReducedMotion } from "@/common/hooks/use-reduced-motion";
import { cn } from "@/common/utils/cn.util";
import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";

interface TokenProps {
  name: string;
  value: string;
}

interface MotionSamplesProps {
  locale: Locale;
  durations: readonly TokenProps[];
  easings: readonly TokenProps[];
  springs: readonly TokenProps[];
  labels: {
    play: string;
    reducedNote: string;
    durations: string;
    easings: string;
    springs: string;
  };
}

/** How many dots show the `stagger` delay. */
const STAGGER_DOTS = [0, 1, 2, 3, 4];

/** Carries its dot three quarters of the track, toward inline-end. */
const MOVER = "absolute inset-y-0 start-0 flex w-3/4 items-center";

const DOT = "size-lg shrink-0 rounded-full bg-primary";

const Row = ({
  name,
  value,
  children,
}: TokenProps & { children: ReactNode }) => (
  <li className="grid grid-cols-1 items-center gap-sm py-md sm:grid-cols-3 sm:gap-lg">
    <div className="flex flex-wrap items-baseline gap-x-md">
      <bdi
        dir="ltr"
        className="font-code text-body-sm font-medium text-on-surface"
      >
        {name}
      </bdi>
      <bdi
        dir="ltr"
        className="font-code text-body-sm text-on-surface-muted tabular-nums"
      >
        {value}
      </bdi>
    </div>
    <div
      aria-hidden="true"
      className="relative h-lg overflow-hidden rounded-full bg-surface-muted sm:col-span-2"
    >
      {children}
    </div>
  </li>
);

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="space-y-md">
    <h3 className="border-b border-border pb-sm text-heading-sm font-semibold text-on-surface rtl:text-heading-sm-ar">
      {title}
    </h3>
    <ul className="divide-y divide-border">{children}</ul>
  </div>
);

/**
 * One sample per Motion token. Play sends each to the other end, so each moves
 * with its own token and nothing moves by itself. Under reduced motion there is
 * no Play button: the samples stay still.
 */
export const MotionSamples = ({
  locale,
  durations,
  easings,
  springs,
  labels,
}: MotionSamplesProps) => {
  const [isPlayed, setIsPlayed] = useState(false);
  // CSS stops its own transitions; a spring already on its way has to be told.
  const isMotionReduced = useReducedMotion();
  const isRtl = LOCALE_DIRECTIONS[locale] === "rtl";
  const moved = isPlayed && "translate-x-full rtl:-translate-x-full";

  return (
    <div className="space-y-2xl">
      <Button
        variant="outline"
        className="motion-reduce:hidden"
        onClick={() => setIsPlayed((isOn) => !isOn)}
      >
        {labels.play}
      </Button>
      <p className="hidden text-body-sm text-on-surface-muted motion-reduce:block rtl:text-body-sm-ar">
        {labels.reducedNote}
      </p>

      <Group title={labels.durations}>
        {durations.map((token) => (
          <Row key={token.name} {...token}>
            {token.name === "stagger" ? (
              // A delay between items, so it shows as dots fading one by one.
              <div className="flex h-full items-center gap-sm">
                {STAGGER_DOTS.map((index) => (
                  <span
                    key={index}
                    data-motion-sample={`stagger-${index}`}
                    className={cn(
                      DOT,
                      "transition-opacity motion-reduce:transition-none",
                      isPlayed && "opacity-25",
                    )}
                    style={{
                      transitionDelay: `calc(var(--transition-delay-stagger) * ${index})`,
                    }}
                  />
                ))}
              </div>
            ) : (
              <span
                className={cn(
                  MOVER,
                  "transition-transform motion-reduce:transition-none",
                  moved,
                )}
                style={{
                  transitionDuration: `var(--transition-duration-${token.name})`,
                }}
              >
                <span
                  data-motion-sample={`duration-${token.name}`}
                  className={DOT}
                />
              </span>
            )}
          </Row>
        ))}
      </Group>

      <Group title={labels.easings}>
        {easings.map((token) => (
          <Row key={token.name} {...token}>
            <span
              className={cn(
                MOVER,
                "transition-transform duration-enter motion-reduce:transition-none",
                moved,
              )}
              style={{
                transitionTimingFunction: `var(--ease-${token.name})`,
              }}
            >
              <span
                data-motion-sample={`easing-${token.name}`}
                className={DOT}
              />
            </span>
          </Row>
        ))}
      </Group>

      <Group title={labels.springs}>
        {springs.map((token) => (
          <Row key={token.name} {...token}>
            <motion.span
              // Mounted anew, it starts where it was heading.
              key={isMotionReduced ? "still" : "moving"}
              className={MOVER}
              initial={false}
              animate={{ x: isPlayed ? (isRtl ? "-100%" : "100%") : "0%" }}
              transition={
                motionTokens.springs[
                  token.name as keyof typeof motionTokens.springs
                ]
              }
            >
              <span
                data-motion-sample={`spring-${token.name}`}
                className={DOT}
              />
            </motion.span>
          </Row>
        ))}
      </Group>
    </div>
  );
};
