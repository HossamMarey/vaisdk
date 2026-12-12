"use client";

import { motion } from "motion/react";

import { motionTokens } from "@sahm/brand/motion";

interface HoopoeStandInProps {
  /** Large in the empty hero; compact when perched on the composer edge. */
  size?: "hero" | "perched";
  /** Faces the reading direction: right-to-left in Arabic, left-to-right in English. */
  isRtl: boolean;
  /** Subtle wing tilt during flight transitions. */
  isFlying?: boolean;
  isReducedMotion: boolean;
}

/**
 * Geometric Hoopoe (هدهد) stand-in carrying a small cobalt arrow (سهم).
 * Placeholder art only, built strictly from Brand color tokens so it works in
 * both light and dark themes.
 */
export const HoopoeStandIn = ({
  size = "hero",
  isRtl,
  isFlying = false,
  isReducedMotion,
}: HoopoeStandInProps) => {
  const sizeClass = size === "hero" ? "size-20" : "size-11";

  return (
    <motion.svg
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className={`${sizeClass} shrink-0 select-none overflow-visible`}
      initial={false}
      animate={{
        scaleX: isRtl ? -1 : 1,
        rotate: !isReducedMotion && isFlying ? (isRtl ? 8 : -8) : 0,
      }}
      transition={
        isReducedMotion ? { duration: 0 } : motionTokens.springs.snappy
      }
    >
      {/* Fanned hoopoe crest (three crown feathers with dark ink tips) */}
      <g>
        <path d="M35 26 L26 11 L33 17 Z" className="fill-warning/80" />
        <circle cx="27" cy="12" r="2.2" className="fill-on-surface" />
        <path d="M40 24 L37 8 L43 16 Z" className="fill-warning" />
        <circle cx="37.5" cy="9" r="2.3" className="fill-on-surface" />
        <path d="M45 25 L48 11 L49 19 Z" className="fill-warning/80" />
        <circle cx="48" cy="12" r="2.1" className="fill-on-surface" />
      </g>

      {/* Tail feathers */}
      <path d="M25 50 L10 61 L16 64 L29 56 Z" className="fill-on-surface" />
      <path
        d="M22 53 L14 59"
        strokeWidth="2"
        strokeLinecap="round"
        className="stroke-surface-elevated"
      />

      {/* Round body */}
      <ellipse
        cx="38"
        cy="47"
        rx="16"
        ry="14"
        className="fill-surface-elevated stroke-border"
        strokeWidth="2"
      />

      {/* Striped hoopoe wing */}
      <motion.g
        initial={false}
        animate={{
          rotate: !isReducedMotion && isFlying ? -18 : 0,
        }}
        style={{ originX: "34px", originY: "46px" }}
        transition={
          isReducedMotion ? { duration: 0 } : motionTokens.springs.flight
        }
      >
        <path
          d="M26 44 C26 38 42 38 44 47 C42 54 29 55 24 51 Z"
          className="fill-on-surface"
        />
        <path
          d="M29 44 L40 44 M28 48 L39 48"
          strokeWidth="2"
          strokeLinecap="round"
          className="stroke-surface-elevated"
        />
      </motion.g>

      {/* Head */}
      <circle
        cx="46"
        cy="31"
        r="11"
        className="fill-surface-elevated stroke-border"
        strokeWidth="2"
      />

      {/* Soft accent cheek */}
      <circle cx="47" cy="34" r="3" className="fill-accent" />

      {/* Eye */}
      <circle cx="49" cy="29" r="2.4" className="fill-on-surface" />
      <circle cx="49.8" cy="28.3" r="0.8" className="fill-surface-elevated" />

      {/* Slender curved beak */}
      <path d="M56 30 L68 33 L56 34 Z" className="fill-on-surface" />

      {/* Small cobalt arrow (سهم) carried in beak */}
      <path
        d="M62 27 L73 35 M73 35 L68 35 M73 35 L71 30"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-primary"
      />

      {/* Perch feet */}
      <path
        d="M35 60 L35 66 M42 60 L42 66 M32 66 L38 66 M39 66 L45 66"
        strokeWidth="2"
        strokeLinecap="round"
        className="stroke-on-surface-muted"
      />
    </motion.svg>
  );
};
