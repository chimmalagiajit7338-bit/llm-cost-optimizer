
import { describe, it, expect } from "vitest";
import { calculateWorkloadCost } from "./costCalculator";

describe("calculateWorkloadCost", () => {
  const workload = {
    requestsPerMonth: 10000,
    inputTokens: 1000,
    outputTokens: 500,
  };

  it("calculates monthly input tokens", () => {
    const result = calculateWorkloadCost(workload, 2, 8);
    expect(result.monthlyInputTokens).toBe(10_000_000);
  });

  it("calculates monthly output tokens", () => {
    const result = calculateWorkloadCost(workload, 2, 8);
    expect(result.monthlyOutputTokens).toBe(5_000_000);
  });

  it("calculates input cost correctly", () => {
    const result = calculateWorkloadCost(workload, 2, 8);
    expect(result.inputCost).toBe(20);
  });

  it("calculates output cost correctly", () => {
    const result = calculateWorkloadCost(workload, 2, 8);
    expect(result.outputCost).toBe(40);
  });

  it("calculates total monthly cost correctly", () => {
    const result = calculateWorkloadCost(workload, 2, 8);
    expect(result.totalCost).toBe(60);
  });

  it("returns zero cost for zero requests", () => {
    const result = calculateWorkloadCost(
      { ...workload, requestsPerMonth: 0 },
      2,
      8,
    );

    expect(result.totalCost).toBe(0);
  });
});
