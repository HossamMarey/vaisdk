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
  const t = useTranslations("bench");
  const names = { memoized: t("memoizedName"), naive: t("naiveName") };
  const measured = MODES.filter((mode) => results[mode]);
  const headerClass = cn(
    CELL_CLASS,
    "sticky top-0 h-auto bg-surface-muted font-semibold whitespace-normal",
  );

  return (
    <section aria-labelledby="bench-blocks-title" className="space-y-sm">
      <h2 id="bench-blocks-title" className={SECTION_TITLE_CLASS}>
        {t("blocksTitle")}
      </h2>
      <p className={HINT_CLASS}>{t("blocksHint")}</p>
      <Table
        containerProps={{
          tabIndex: 0,
          role: "region",
          "aria-label": t("blocksRegionLabel"),
          className:
            "max-h-96 overflow-auto rounded-md border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        }}
        className={TABLE_CLASS}
      >
        <TableHeader className="[&_tr]:border-b-0 [&_tr]:hover:bg-transparent">
          <TableRow className="border-b-0">
            <TableHead scope="col" className={headerClass}>
              {t("blockColumn")}
            </TableHead>
            {measured.flatMap((mode) =>
              [
                t("rendersColumn", { mode: names[mode] }),
                t("extraColumn", { mode: names[mode] }),
              ].map((label) => (
                <TableHead key={label} scope="col" className={headerClass}>
                  {label}
                </TableHead>
              )),
            )}
            <TableHead scope="col" className={headerClass}>
              {t("startsWithColumn")}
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
                {formatNumber(key + 1, locale)}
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
                    {formatNumber(total, locale)}
                  </TableCell>,
                  <TableCell
                    key={`${mode}-extra`}
                    className={cn(
                      CELL_CLASS,
                      "whitespace-normal",
                      extra > 0 && "font-semibold text-warning",
                    )}
                  >
                    {formatNumber(extra, locale)}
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
