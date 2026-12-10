import { z } from "zod";

const chartSeriesSchema = z.object({
  key: z.string().trim().min(1),
  label: z.string().trim().min(1),
});

const chartRowSchema = z.record(z.string(), z.unknown());

/**
 * Schema for a ` ```chart ` block (DECISIONS.md).
 * Every row must hold `xKey` (string or finite number) and a finite number
 * for each series key.
 */
export const chartSpecSchema = z
  .object({
    type: z.enum(["bar", "line"]),
    xKey: z.string().trim().min(1),
    series: z.array(chartSeriesSchema).min(1),
    data: z.array(chartRowSchema).min(1),
  })
  .superRefine((spec, context) => {
    for (const [rowIndex, row] of spec.data.entries()) {
      const xValue = row[spec.xKey];
      const isValidX =
        typeof xValue === "string" ||
        (typeof xValue === "number" && Number.isFinite(xValue));
      if (!isValidX) {
        context.addIssue({
          code: "custom",
          path: ["data", rowIndex, spec.xKey],
          message: `Row ${rowIndex} must include a string or finite number for "${spec.xKey}".`,
        });
      }

      for (const entry of spec.series) {
        const value = row[entry.key];
        if (typeof value !== "number" || !Number.isFinite(value)) {
          context.addIssue({
            code: "custom",
            path: ["data", rowIndex, entry.key],
            message: `Row ${rowIndex} must include a finite number for "${entry.key}".`,
          });
        }
      }
    }
  });

export type ChartSeries = z.infer<typeof chartSeriesSchema>;
export type ChartSpec = z.infer<typeof chartSpecSchema>;

/** Parses a JSON string as a validated `ChartSpec`, or returns `null`. */
export const parseChartSpec = (raw: string): ChartSpec | null => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  const result = chartSpecSchema.safeParse(parsed);
  return result.success ? result.data : null;
};
