export type CheckStatus = "pass" | "warning" | "fail" | "skipped";
export type Confidence = "verified" | "unverified" | "n/a";

export interface CompatResult {
  status: CheckStatus;
  rule: string;
  reason: string;
  confidence: Confidence;
  involvedIds: string[];
}

export const STATUS_LABEL: Record<CheckStatus, string> = {
  pass: "Pass",
  warning: "Warning",
  fail: "Fail",
  skipped: "Skipped",
};
