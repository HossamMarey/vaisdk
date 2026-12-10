export type ToolCallStatus = "pending" | "done" | "error" | "stopped";

export type SourceLink = {
  id: string;
  url: string;
  title: string;
  snippet?: string;
};
