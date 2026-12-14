export type ExportFormat = "png" | "jpeg" | "webp";

export type ExportOptions = {
  width: number;
  height: number;
} & (
  | { format: "png" }
  | { format: "jpeg"; quality?: number; backgroundColor?: string }
  | { format: "webp"; quality?: number }
);
