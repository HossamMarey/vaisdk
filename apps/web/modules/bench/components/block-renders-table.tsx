import { BENCH_COPY } from "@sahm/i18n";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/common/components/ui/table";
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
    "sticky top-0 h-auto bg-surface-muted font-semibold whitespace-normal",
  );

  return (
    <section aria-labelledby="bench-blocks-title" className="space-y-sm">
      <h2 id="bench-blocks-title" className={SECTION_TITLE_CLASS}>
        {copy.blocksTitle}
      </h2>
      <p className={HINT_CLASS}>{copy.blocksHint}</p>
      <Table
        containerProps={{
          tabIndex: 0,
          role: "region",
          "aria-label": copy.blocksRegionLabel,
          className:
            "max-h-96 overflow-auto rounded-md border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        }}
        className={TABLE_CLASS}
      >
        <TableHeader className="[&_tr]:border-b-0 [&_tr]:hover:bg-transparent">
          <TableRow className="border-b-0">
            <TableHead scope="col" className={headerClass}>
              {copy.blockColumn}
            </TableHead>
            {measured.flatMap((mode) =>
              [copy.rendersColumn, copy.extraColumn].map((label) => (
                <TableHead
                  key={label + mode}
                  scope="col"
                  className={headerClass}
                >
                  {label.replace("{mode}", names[mode])}
                </TableHead>
              )),
            )}
            <TableHead scope="col" className={headerClass}>
              {copy.startsWithColumn}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {SAMPLE_BLOCKS.map(({ key, source }) => (
            <TableRow key={key} className="border-b-0">
              <TableHead
                scope="row"
                className={cn(
                  CELL_CLASS,
                  "h-auto font-normal whitespace-normal",
                )}
              >
                {number.format(key + 1)}
              </TableHead>
              {measured.flatMap((mode) => {
                const { total, extra } = sumRenders(
                  results[mode]?.blocks.filter((block) => block.key === key) ??
                    [],
                );

                return [
                  <TableCell
                    key={`${mode}-total`}
                    className={cn(CELL_CLASS, "whitespace-normal")}
                  >
                    {number.format(total)}
                  </TableCell>,
                  <TableCell
                    key={`${mode}-extra`}
                    className={cn(
                      CELL_CLASS,
                      "whitespace-normal",
                      extra > 0 && "font-semibold text-warning",
                    )}
                  >
                    {number.format(extra)}
                  </TableCell>,
                ];
              })}
              <TableCell className={cn(CELL_CLASS, "whitespace-normal")}>
                <span
                  dir="ltr"
                  lang="en"
                  className="line-clamp-1 font-code break-all"
                >
                  {source.trim().split("\n")[0]}
                </span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
};
