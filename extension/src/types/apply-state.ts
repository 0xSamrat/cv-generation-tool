export type OrchestratorState =
  | { phase: "idle" }
  | { phase: "running"; queue: string[]; currentIndex: number; currentJobId: string }
  | { phase: "paused_for_review"; tabId: number; jobId: string }
  | { phase: "confirm_success"; tabId: number; jobId: string }
  | { phase: "blocked"; tabId: number; jobId: string; reason: string }
  | { phase: "complete"; results: ApplyResults };

export interface ApplyResults {
  applied: number;
  failed: number;
  skipped: number;
}
