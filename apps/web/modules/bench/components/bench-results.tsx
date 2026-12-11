import { useTranslations } from "next-intl";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/common/components/ui/table";
import { cn } from "@/common/utils/cn.util";
import { formatNumber } from "@/common/utils/format-number.util";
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
  const t = useTranslations("bench");
  const format = (value: number, decimals = 0) =>
    formatNumber(value, locale, { maximumFractionDigits: decimals });
  const names = { memoized: t("memoizedName"), naive: t("naiveName") };
  const rows: [label: string, read: (result: BenchResult) => string][] = [
    [t("totalRendersLabel"), ({ blocks }) => format(sumRenders(blocks).total)],
    [t("extraRendersLabel"), ({ blocks }) => format(sumRenders(blocks).extra)],
    [
      t("commitTimeLabel"),
      ({ averageCommitMs }) =>
        averageCommitMs === undefined
          ? t("commitTimeUnavailable")
          : t("milliseconds", { value: format(averageCommitMs, 2) }),
    ],
    [t("droppedFramesLabel"), ({ droppedFrames }) => format(droppedFrames)],
    [
      t("durationLabel"),
      ({ durationMs }) => t("seconds", { value: format(durationMs / 1000, 1) }),
    ],
  ];
  const isCommitTimeMissing = MODES.some(
    (mode) => results[mode] && results[mode].averageCommitMs === undefined,
  );

  return (
    <section aria-labelledby="bench-results-title" className="space-y-sm">
      <h2 id="bench-results-title" className={SECTION_TITLE_CLASS}>
        {t("resultsTitle")}
      </h2>
      <Table className={TABLE_CLASS}>
        <TableHeader className="[&_tr]:border-b-0 [&_tr]:hover:bg-transparent">
          <TableRow className="border-b-0">
            <TableHead
              scope="col"
              className={cn(
                CELL_CLASS,
                "h-auto font-semibold whitespace-normal",
              )}
            >
              {t("measureColumn")}
            </TableHead>
            {MODES.map((mode) => (
              <TableHead
                key={mode}
                scope="col"
                className={cn(
                  CELL_CLASS,
                  "h-auto font-semibold whitespace-normal",
                )}
              >
                {names[mode]}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(([label, read]) => (
            <TableRow key={label} className="border-b-0">
              <TableHead
                scope="row"
                className={cn(
                  CELL_CLASS,
                  "h-auto font-normal whitespace-normal",
                )}
              >
                {label}
              </TableHead>
              {MODES.map((mode) => {
                const result = results[mode];

                return (
                  <TableCell
                    key={mode}
                    className={cn(CELL_CLASS, "whitespace-normal")}
                  >
                    {result ? (
                      read(result)
                    ) : (
                      <span className="text-on-surface-muted">
                        {t("notRunLabel")}
                      </span>
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {isCommitTimeMissing ? (
        <p className={HINT_CLASS}>{t("commitTimeHint")}</p>
      ) : null}
    </section>
  );
};
