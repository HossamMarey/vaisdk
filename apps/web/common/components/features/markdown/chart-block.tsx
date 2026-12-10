"use client";

import { useEffect, useMemo, useState } from "react";

import { MARKDOWN_COPY } from "@sahm/i18n";
import { type ChartSpec, parseChartSpec } from "@sahm/markdown";

import { useLocale } from "@/common/hooks/use-locale";
import { useReducedMotion } from "@/common/hooks/use-reduced-motion";
import { LOCALE_DIRECTIONS } from "@/config/locales.const";
import { loadRecharts, type RechartsModule } from "@/lib/recharts.lib";

import type { CodeFenceProps } from "./code-block";
import { CodeBlockView } from "./code-block-view";

const SERIES_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

const CHART_MARGIN = { top: 8, right: 12, left: 0, bottom: 4 };

const TICK_STYLE = {
  fill: "var(--muted-foreground)",
  fontSize: 12,
};

const TOOLTIP_STYLE = {
  backgroundColor: "var(--popover)",
  borderColor: "var(--border)",
  borderRadius: "var(--radius)",
  color: "var(--popover-foreground)",
  fontSize: "0.8125rem",
};

const LEGEND_STYLE = {
  paddingTop: 12,
  fontSize: "0.8125rem",
  color: "var(--foreground)",
};

const BAR_RADIUS: [number, number, number, number] = [6, 6, 0, 0];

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
      <div className="h-1/3 w-full max-w-10 rounded-t-sm bg-surface-muted animate-pulse motion-reduce:animate-none" />
      <div className="h-1/2 w-full max-w-10 rounded-t-sm bg-surface-muted animate-pulse motion-reduce:animate-none" />
      <div className="h-2/3 w-full max-w-10 rounded-t-sm bg-surface-muted animate-pulse motion-reduce:animate-none" />
      <div className="h-5/6 w-full max-w-10 rounded-t-sm bg-surface-muted animate-pulse motion-reduce:animate-none" />
    </div>
    <p className="text-center font-label text-label leading-label text-on-surface-muted rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
      {label}
    </p>
  </div>
);

const ChartCanvas = ({
  recharts,
  spec,
  isAnimated,
}: {
  recharts: RechartsModule;
  spec: ChartSpec;
  isAnimated: boolean;
}) => {
  const {
    ResponsiveContainer,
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
        tickMargin={8}
      />
      <YAxis
        axisLine={false}
        tickLine={false}
        tick={TICK_STYLE}
        tickMargin={8}
        width={48}
      />
      <Tooltip
        contentStyle={TOOLTIP_STYLE}
        cursor={
          spec.type === "bar"
            ? { fill: "var(--muted)", opacity: 0.5 }
            : { stroke: "var(--border)" }
        }
      />
      <Legend wrapperStyle={LEGEND_STYLE} />
    </>
  );

  return (
    <div dir="ltr" lang="en" aria-hidden="true" className="h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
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
                maxBarSize={48}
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
      </ResponsiveContainer>
    </div>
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
  const copy = MARKDOWN_COPY[locale];
  const dir = LOCALE_DIRECTIONS[locale];
  const isReducedMotion = useReducedMotion();

  const spec = useMemo(
    () => (isClosed ? parseChartSpec(code) : null),
    [code, isClosed],
  );

  const [recharts, setRecharts] = useState<RechartsModule | null>(null);
  const [hasLoadError, setHasLoadError] = useState(false);

  const shouldLoad = isClosed && spec !== null;

  useEffect(() => {
    if (!shouldLoad || recharts) {
      return;
    }

    let isCancelled = false;

    void loadRecharts().then(
      (loaded) => {
        if (!isCancelled) {
          setRecharts(loaded);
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
  }, [recharts, shouldLoad]);

  // Cut off by Stop, invalid JSON/schema, or failed chunk load -> code view.
  if ((!isClosed && !isLive) || (isClosed && !spec) || hasLoadError) {
    return <CodeBlockView code={code} language={language} />;
  }

  return (
    <figure
      role="group"
      aria-label={copy.chartRegionLabel}
      className="my-sm w-full max-w-full min-w-0 overflow-hidden rounded-md border border-border bg-surface-elevated p-md"
    >
      {spec && recharts ? (
        <>
          <ChartCanvas
            recharts={recharts}
            spec={spec}
            isAnimated={!isReducedMotion}
          />
          <table className="sr-only" dir={dir} lang={locale}>
            <caption>{copy.chartDataTableCaption}</caption>
            <thead>
              <tr>
                <th scope="col">{spec.xKey}</th>
                {spec.series.map((entry) => (
                  <th key={entry.key} scope="col">
                    {entry.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {spec.data.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  <th scope="row">{String(row[spec.xKey] ?? "")}</th>
                  {spec.series.map((entry) => (
                    <td key={entry.key}>{String(row[entry.key] ?? "")}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <ChartPlaceholder
          dir={dir}
          lang={locale}
          label={copy.chartLoadingLabel}
        />
      )}
    </figure>
  );
};
