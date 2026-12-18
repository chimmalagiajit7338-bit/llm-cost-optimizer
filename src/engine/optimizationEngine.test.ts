
import { describe, it, expect } from "vitest";
import { optimizeWorkload } from "./optimizationEngine";
import type { ModelPricing } from "../data/modelPricing";

const currentModel: ModelPricing = {
  id: "model-a",
  provider: "OpenAI",
  name: "Model A",
  tier: "Flagship",
  inputPricePerMillion: 5,
  outputPricePerMillion: 15,
  cachedInputPricePerMillion: 1,
  batchInputPricePerMillion: 2.5,
  batchOutputPricePerMillion: 7.5,
  pricingSource: "Test fixture",
  lastVerified: "2026-12-18",
};

const cheaperModel: ModelPricing = {
  id: "model-b",
  provider: "DeepSeek",
  name: "Model B",
  tier: "Smallest",
  inputPricePerMillion: 1,
  outputPricePerMillion: 2,
  cachedInputPricePerMillion: null,
  batchInputPricePerMillion: null,
  batchOutputPricePerMillion: null,
  pricingSource: "Test fixture",
  lastVerified: "2026-12-18",
};

const workload = {
  requestsPerMonth: 1000,
  inputTokens: 1000,
  outputTokens: 500,
  repeatedPrefixShare: 50,
  batchRequests: 0,
};

describe("optimizeWorkload", () => {
  it("calculates baseline cost correctly", () => {
    const result = optimizeWorkload(workload, currentModel);
    expect(result.baselineCost).toBe(12.5);
  });

  it("calculates caching savings", () => {
    const result = optimizeWorkload(workload, currentModel);
    expect(result.cachingSavings).toBe(2);
    expect(result.optimizedCost).toBe(10.5);
  });

  it("calculates batch savings", () => {
    const result = optimizeWorkload(
      { ...workload, repeatedPrefixShare: 0, batchRequests: 500 },
      currentModel,
    );
    expect(result.batchSavings).toBe(3.125);
    expect(result.optimizedCost).toBe(9.375);
  });

 it("calculates routing savings", () => {
  const result = optimizeWorkload(workload, currentModel, {
    targetModel: cheaperModel,
    easyRequestSharePercent: 50,
  });
  expect(result.routingSavings).toBe(5.25);
  expect(result.optimizedCost).toBe(6.25);
});

  it("does not apply batch and caching to the same requests", () => {
  const result = optimizeWorkload(
    { ...workload, batchRequests: 500 },
    currentModel,
  );

  expect(result.batchSavings).toBe(3.125);
  expect(result.cachingSavings).toBe(1);
  expect(result.optimizedCost).toBe(8.375);
});

  it("returns zero savings when no optimization is available", () => {
    const result = optimizeWorkload(
      { ...workload, repeatedPrefixShare: 0 },
      cheaperModel,
    );

    expect(result.totalSavings).toBe(0);
  });
});
