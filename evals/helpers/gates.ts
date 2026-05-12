import type { EvalSuiteReport } from "./types.js";

export function applyGate(report: EvalSuiteReport, minimums: Record<string, number>) {
  const reasons: string[] = [];
  for (const [category, minimum] of Object.entries(minimums)) {
    if (minimum === 0) continue;
    const actual = report.summary.byCategory[category]?.total ?? 0;
    if (actual < minimum) {
      reasons.push(`${category} has ${actual} cases; minimum is ${minimum}`);
    }
  }
  if (report.summary.failed > 0) {
    reasons.push(`${report.summary.failed} mandatory eval case(s) failed`);
  }
  if ((report.summary.clientSafetyFailures ?? 0) > 0) {
    reasons.push(`${report.summary.clientSafetyFailures} client-safety failure(s)`);
  }
  if ((report.summary.falsePositiveFailures ?? 0) > 0) {
    reasons.push(`${report.summary.falsePositiveFailures} false-positive failure(s)`);
  }
  if ((report.summary.invalidRefFailures ?? 0) > 0) {
    reasons.push(`${report.summary.invalidRefFailures} invalid-ref failure(s)`);
  }
  report.gate = {
    passed: reasons.length === 0,
    reasons,
    minimums
  };
  return report;
}
