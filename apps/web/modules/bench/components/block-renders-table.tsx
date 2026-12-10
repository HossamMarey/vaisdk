import { BENCH_COPY } from "@sahm/i18n";

import { cn } from "@/common/utils/cn.util";
import type { Locale } from "@/config/locales.const";

import {
  CELL_CLASS,
  HINT_CLASS,
  SECTION_TITLE_CLASS,
  TABLE_CLASS,
} from "../constants/bench-styles.const";
import { SAMPLE_BLOCKS } from "../constants/sample-answer.const";
import type { BenchMode, BenchResult } from "../types/bench.types";
import { sumRenders } from "../utils/sum-renders.util";

interface BlockRendersTableProps {
  locale: Locale;
  results: Partial<Record<BenchMode, BenchResult>>;
}

const MODES = ["memoized", "naive"] as const;

/** How often each Block of the Answer rendered, each way. */
export const BlockRendersTable = ({
  locale,
  results,
}: BlockRendersTableProps) => {
  const copy = BENCH_COPY[locale];
  const number = new Intl.NumberFormat(locale);
  const names = { memoized: copy.memoizedName, naive: copy.naiveName };
  const measured = MODES.filter((mode) => results[mode]);
  const headerClass = cn(
    CELL_CLASS,
    "sticky top-0 bg-surface-muted font-semibold",
  );

  return (
    <section aria-labelledby="bench-blocks-title" className="space-y-sm">
      <h2 id="bench-blocks-title" className={SECTION_TITLE_CLASS}>
        {copy.blocksTitle}
      </h2>
      <p className={HINT_CLASS}>{copy.blocksHint}</p>
      <div
        tabIndex={0}
        role="region"
        aria-label={copy.blocksRegionLabel}
        className="max-h-96 overflow-auto rounded-md border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <table className={TABLE_CLASS}>
          <thead>
            <tr>
              <th scope="col" className={headerClass}>
                {copy.blockColumn}
              </th>
              {measured.flatMap((mode) =>
                [copy.rendersColumn, copy.extraColumn].map((label) => (
                  <th key={label + mode} scope="col" className={headerClass}>
                    {label.replace("{mode}", names[mode])}
                  </th>
                )),
              )}
              <th scope="col" className={headerClass}>
                {copy.startsWithColumn}
              </th>
            </tr>
          </thead>
          <tbody>
            {SAMPLE_BLOCKS.map(({ key, source }) => (
              <tr key={key}>
                <th scope="row" className={cn(CELL_CLASS, "font-normal")}>
                  {number.format(key + 1)}
                </th>
                {measured.flatMap((mode) => {
                  const { total, extra } = sumRenders(
                    results[mode]?.blocks.filter(
                      (block) => block.key === key,
                    ) ?? [],
                  );

                  return [
                    <td key={`${mode}-total`} className={CELL_CLASS}>
                      {number.format(total)}
                    </td>,
                    <td
                      key={`${mode}-extra`}
                      className={cn(
                        CELL_CLASS,
                        extra > 0 && "font-semibold text-warning",
                      )}
                    >
                      {number.format(extra)}
                    </td>,
                  ];
                })}
                <td className={CELL_CLASS}>
                  <span
                    dir="ltr"
                    lang="en"
                    className="line-clamp-1 font-code break-all"
                  >
                    {source.trim().split("\n")[0]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
