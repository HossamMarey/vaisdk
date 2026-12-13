import { tokens } from "@sahm/brand/tokens";

import { getTranslator } from "@/common/utils/get-translator.util";
import type { Locale } from "@/config/locales.const";

import { MotionSamples } from "./motion-samples";
import { SectionHeading } from "./section-heading";

interface MotionSectionProps {
  locale: Locale;
}

/** The Motion tokens of DESIGN.md, each shown moving. */
export const MotionSection = ({ locale }: MotionSectionProps) => {
  const t = getTranslator(locale, "brandGuide.motion");
  const { durations, easings, springs } = tokens.motion;

  return (
    <section
      id="motion"
      aria-labelledby="motion-heading"
      className="scroll-mt-lg space-y-lg md:scroll-mt-composer-height"
    >
      <SectionHeading
        id="motion-heading"
        title={t("heading")}
        description={t("description")}
      />

      <MotionSamples
        locale={locale}
        durations={Object.entries(durations).map(([name, milliseconds]) => ({
          name,
          value: `${milliseconds}ms`,
        }))}
        easings={Object.entries(easings).map(([name, points]) => ({
          name,
          value: `cubic-bezier(${points.join(", ")})`,
        }))}
        springs={Object.entries(springs).map(([name, spring]) => ({
          name,
          value: `stiffness ${spring.stiffness} · damping ${spring.damping} · mass ${spring.mass}`,
        }))}
        labels={{
          play: t("play"),
          reducedNote: t("reducedNote"),
          durations: t("durationsTitle"),
          easings: t("easingsTitle"),
          springs: t("springsTitle"),
        }}
      />
    </section>
  );
};
