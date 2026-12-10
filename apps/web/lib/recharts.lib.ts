export type RechartsModule = Pick<
  typeof import("recharts"),
  | "ResponsiveContainer"
  | "BarChart"
  | "LineChart"
  | "Bar"
  | "Line"
  | "XAxis"
  | "YAxis"
  | "CartesianGrid"
  | "Tooltip"
  | "Legend"
>;

let cachedPromise: Promise<RechartsModule> | null = null;

/**
 * Loads Recharts on first chart appearance and caches the module.
 * Clears the cache on failure so a subsequent chart can retry.
 */
export const loadRecharts = (): Promise<RechartsModule> => {
  cachedPromise ??= import("recharts").catch((error: unknown) => {
    cachedPromise = null;
    throw error;
  });

  return cachedPromise;
};
