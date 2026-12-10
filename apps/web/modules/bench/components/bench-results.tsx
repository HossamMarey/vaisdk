import { BENCH_COPY } from "@sahm/i18n";

import { cn } from "@/common/utils/cn.util";
import type { Locale } from "@/config/locales.const";

import {
  CELL_CLASS,
  HINT_CLASS,
  SECTION_TITLE_CLASS,
  TABLE_CLASS,
} from "../constants/bench-styles.const";
import type { BenchMode, BenchResult } from "../types/bench.types";
import { sumRenders } from "../utils/sum-renders.util";

interface BenchResultsProps {
  locale: Locale;
  results: Partial<Record<BenchMode, BenchResult>>;
}

const MODES = ["memoized", "naive"] as const;

/** What each way measured, side by side. */
export const BenchResults = ({ locale, results }: BenchResultsProps) => {
  const copy = BENCH_COPY[locale];
  const format = (value: number, decimals = 0) =>
    new Intl.NumberFormat(locale, {
      maximumFractionDigits: decimals,
    }).format(value);
  const names = { memoized: copy.memoizedName, naive: copy.naiveName };
  const rows: [label: string, read: (result: BenchResult) => string][] = [
    [copy.totalRendersLabel, ({ blocks }) => format(sumRenders(blocks).total)],
    [copy.extraRendersLabel, ({ blocks }) => format(sumRenders(blocks).extra)],
    [
      copy.commitTimeLabel,
      ({ averageCommitMs }) =>
        averageCommitMs === undefined
          ? copy.commitTimeUnavailable
          : copy.milliseconds.replace("{value}", format(averageCommitMs, 2)),
    ],
    [copy.droppedFramesLabel, ({ droppedFrames }) => format(droppedFrames)],
    [
      copy.durationLabel,
      ({ durationMs }) =>
        copy.seconds.replace("{value}", format(durationMs / 1000, 1)),
    ],
  ];
  const isCommitTimeMissing = MODES.some(
    (mode) => results[mode] && results[mode].averageCommitMs === undefined,
  );

  return (
    <section aria-labelledby="bench-results-title" className="space-y-sm">
      <h2 id="bench-results-title" className={SECTION_TITLE_CLASS}>
        {copy.resultsTitle}
      </h2>
      <table className={TABLE_CLASS}>
        <thead>
          <tr>
            <th scope="col" className={cn(CELL_CLASS, "font-semibold")}>
              {copy.measureColumn}
            </th>
            {MODES.map((mode) => (
              <th
                key={mode}
                scope="col"
                className={cn(CELL_CLASS, "font-semibold")}
              >
                {names[mode]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, read]) => (
            <tr key={label}>
              <th scope="row" className={cn(CELL_CLASS, "font-normal")}>
                {label}
              </th>
              {MODES.map((mode) => {
                const result = results[mode];

                return (
                  <td key={mode} className={CELL_CLASS}>
                    {result ? (
                      read(result)
                    ) : (
                      <span className="text-on-surface-muted">
                        {copy.notRunLabel}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {isCommitTimeMissing ? (
        <p className={HINT_CLASS}>{copy.commitTimeHint}</p>
      ) : null}
    </section>
  );
};
