/** How hard a reasoning Model thinks before answering. */
export const EFFORTS = ["low", "medium", "high"] as const;

export type Effort = (typeof EFFORTS)[number];

export const DEFAULT_EFFORT: Effort = "medium";
