"use client";

import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";

import { tokens } from "@sahm/brand/tokens";
import { type ChartSpec, parseChartSpec } from "@sahm/markdown";

import { Skeleton } from "@/common/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/common/components/ui/table";
import { useLocale } from "@/common/hooks/use-locale";
import { useReducedMotion } from "@/common/hooks/use-reduced-motion";
import { LOCALE_DIRECTIONS } from "@/config/locales.const";
import { loadRecharts, type RechartsModule } from "@/lib/recharts.lib";

import type { CodeFenceProps } from "./code-block";
import { CodeBlockView } from "./code-block-view";

type ChartUiModule = typeof import("@/common/components/ui/chart");

const SERIES_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

// Recharts takes numbers, so sizes are read from the Brand tokens themselves.
const { rounded, spacing, typography } = tokens;
const LABEL_SIZE = typography.label.fontSize;

const CHART_MARGIN = {
  top: spacing.sm,
  right: spacing.md,
  left: 0,
  bottom: spacing.xs,
};

const TICK_STYLE = {
  fill: "var(--muted-foreground)",
  fontSize: LABEL_SIZE,
};

const BAR_RADIUS: [number, number, number, number] = [
  rounded.sm,
  rounded.sm,
  0,
  0,
];

const getSeriesColor = (index: number): string =>
  SERIES_COLORS[index % SERIES_COLORS.length] ?? SERIES_COLORS[0];

const ChartPlaceholder = ({
  dir,
  lang,
  label,
}: {
  dir: "ltr" | "rtl";
  lang: string;
  label: string;
}) => (
  <div
    dir={dir}
    lang={lang}
    role="status"
    aria-live="polite"
    className="flex h-72 w-full flex-col justify-between rounded-sm bg-surface-muted/40 p-md"
  >
    <div
      aria-hidden="true"
      className="flex flex-1 items-end justify-around gap-sm px-sm pb-sm"
    >
      <Skeleton className="h-1/3 w-full max-w-10 rounded-t-sm rounded-b-none bg-surface-muted" />
      <Skeleton className="h-1/2 w-full max-w-10 rounded-t-sm rounded-b-none bg-surface-muted" />
      <Skeleton className="h-2/3 w-full max-w-10 rounded-t-sm rounded-b-none bg-surface-muted" />
      <Skeleton className="h-5/6 w-full max-w-10 rounded-t-sm rounded-b-none bg-surface-muted" />
    </div>
    <p className="text-center font-label text-label leading-label text-on-surface-muted rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
      {label}
    </p>
  </div>
);

const ChartCanvas = ({
  recharts,
  chartUi,
  spec,
  isAnimated,
}: {
  recharts: RechartsModule;
  chartUi: ChartUiModule;
  spec: ChartSpec;
  isAnimated: boolean;
}) => {
  const {
    BarChart,
    LineChart,
    Bar,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
  } = recharts;
  const { ChartContainer, ChartLegendContent, ChartTooltipContent } = chartUi;

  const chartConfig = useMemo(
    () =>
      Object.fromEntries(
        spec.series.map((entry) => [entry.key, { label: entry.label }]),
      ),
    [spec.series],
  );

  const axesAndChrome = (
    <>
      <CartesianGrid
        stroke="var(--border)"
        strokeDasharray="3 3"
        vertical={false}
      />
      <XAxis
        dataKey={spec.xKey}
        axisLine={false}
        tickLine={false}
        tick={TICK_STYLE}
        tickMargin={spacing.sm}
      />
      <YAxis
        axisLine={false}
        tickLine={false}
        tick={TICK_STYLE}
        tickMargin={spacing.sm}
        width={spacing["3xl"]}
      />
      <Tooltip
        content={<ChartTooltipContent />}
        cursor={
          spec.type === "bar"
            ? { fill: "var(--muted)", opacity: 0.5 }
            : { stroke: "var(--border)" }
        }
      />
      <Legend content={<ChartLegendContent />} />
    </>
  );

  return (
    <ChartContainer
      config={chartConfig}
      responsiveContainer={recharts.ResponsiveContainer}
      dir="ltr"
      lang="en"
      aria-hidden="true"
      className="aspect-auto h-72 w-full min-w-0"
    >
      {spec.type === "bar" ? (
        <BarChart data={spec.data} margin={CHART_MARGIN}>
          {axesAndChrome}
          {spec.series.map((entry, index) => (
            <Bar
              key={entry.key}
              dataKey={entry.key}
              name={entry.label}
              fill={getSeriesColor(index)}
              radius={BAR_RADIUS}
              maxBarSize={spacing["3xl"]}
              isAnimationActive={isAnimated}
            />
          ))}
        </BarChart>
      ) : (
        <LineChart data={spec.data} margin={CHART_MARGIN}>
          {axesAndChrome}
          {spec.series.map((entry, index) => (
            <Line
              key={entry.key}
              type="monotone"
              dataKey={entry.key}
              name={entry.label}
              stroke={getSeriesColor(index)}
              strokeWidth={2}
              dot={{ r: 3, strokeWidth: 2, fill: "var(--card)" }}
              activeDot={{ r: 5 }}
              isAnimationActive={isAnimated}
            />
          ))}
        </LineChart>
      )}
    </ChartContainer>
  );
};

/**
 * Renders a ` ```chart ` code fence as a bar or line chart once its fence
 * closes. Holds a fixed-height placeholder while streaming, falls back to
 * `<CodeBlockView>` when invalid or cut off by Stop, and exposes the data as a
 * screen-reader table.
 */
export const ChartBlock = ({
  code,
  language,
  isClosed,
  isLive,
}: CodeFenceProps) => {
  const locale = useLocale();
  const t = useTranslations("markdown");
  const dir = LOCALE_DIRECTIONS[locale];
  const isReducedMotion = useReducedMotion();

  const spec = useMemo(
    () => (isClosed ? parseChartSpec(code) : null),
    [code, isClosed],
  );

  const [chartRuntime, setChartRuntime] = useState<{
    recharts: RechartsModule;
    chartUi: ChartUiModule;
  } | null>(null);
  const [hasLoadError, setHasLoadError] = useState(false);

  const shouldLoad = isClosed && spec !== null;

  useEffect(() => {
    if (!shouldLoad || chartRuntime) {
      return;
    }

    let isCancelled = false;

    void Promise.all([
      loadRecharts(),
      import("@/common/components/ui/chart"),
    ]).then(
      ([recharts, chartUi]) => {
        if (!isCancelled) {
          setChartRuntime({ recharts, chartUi });
          setHasLoadError(false);
        }
      },
      () => {
        if (!isCancelled) {
          setHasLoadError(true);
        }
      },
    );

    return () => {
      isCancelled = true;
    };
  }, [chartRuntime, shouldLoad]);

  // Cut off by Stop, invalid JSON/schema, or failed chunk load -> code view.
  if ((!isClosed && !isLive) || (isClosed && !spec) || hasLoadError) {
    return <CodeBlockView code={code} language={language} />;
  }

  return (
    <figure
      role="group"
      aria-label={t("chartRegionLabel")}
      // `relative` so that the screen-reader table, which a table can't shrink
      // to a pixel, is cut off here and doesn't stretch the page.
      className="relative my-sm w-full max-w-full min-w-0 overflow-hidden rounded-md border border-border bg-surface-elevated p-md"
    >
      {spec && chartRuntime ? (
        <>
          <ChartCanvas
            recharts={chartRuntime.recharts}
            chartUi={chartRuntime.chartUi}
            spec={spec}
            isAnimated={!isReducedMotion}
          />
          <Table
            containerProps={{ className: "sr-only" }}
            className="sr-only"
            dir={dir}
            lang={locale}
          >
            <TableCaption>{t("chartDataTableCaption")}</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">{spec.xKey}</TableHead>
                {spec.series.map((entry) => (
                  <TableHead key={entry.key} scope="col">
                    {entry.label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {spec.data.map((row, rowIndex) => (
                <TableRow key={rowIndex}>
                  <TableHead scope="row">
                    {String(row[spec.xKey] ?? "")}
                  </TableHead>
                  {spec.series.map((entry) => (
                    <TableCell key={entry.key}>
                      {String(row[entry.key] ?? "")}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      ) : (
        <ChartPlaceholder
          dir={dir}
          lang={locale}
          label={t("chartLoadingLabel")}
        />
      )}
    </figure>
  );
};
