export interface LocalJob {
  id: string;
  url: string;
  title: string;
  company: string;
  location: string;
  description: string;
  source: "mcp" | "api";
  selected: boolean;
  importedAt: number;
  status: "pending" | "applying" | "applied" | "failed" | "skipped";
  failReason?: string;
}

export interface AppliedRecord {
  url: string;
  appliedAt: number;
  applicationId?: string;
}
