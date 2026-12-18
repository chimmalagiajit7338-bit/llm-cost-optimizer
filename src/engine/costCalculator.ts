
export interface WorkloadForCalculation {
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
}

export interface CostBreakdown {
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  inputCost: number;
  outputCost: number;
  totalCost: number;
}

export function calculateWorkloadCost(
  workload: WorkloadForCalculation,
  inputPricePerMillion: number,
  outputPricePerMillion: number,
): CostBreakdown {
  const monthlyInputTokens =
    workload.requestsPerMonth * workload.inputTokens;

  const monthlyOutputTokens =
    workload.requestsPerMonth * workload.outputTokens;

  const inputCost =
    (monthlyInputTokens / 1_000_000) * inputPricePerMillion;

  const outputCost =
    (monthlyOutputTokens / 1_000_000) * outputPricePerMillion;

  return {
    monthlyInputTokens,
    monthlyOutputTokens,
    inputCost,
    outputCost,
    totalCost: inputCost + outputCost,
  };
}
