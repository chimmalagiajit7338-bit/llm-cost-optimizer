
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

  it("does not produce caching savings when repeated prefix share is zero", () => {
    const result = optimizeWorkload(
      { ...workload, repeatedPrefixShare: 0 },
      currentModel,
    );
    expect(result.cachingSavings).toBe(0);
    expect(result.optimizedCost).toBe(result.baselineCost);
  });

  it("calculates maximum caching savings at 100% repeated prefix share", () => {
    const result = optimizeWorkload(
      { ...workload, repeatedPrefixShare: 100 },
      currentModel,
    );
    expect(result.cachingSavings).toBe(4);
    expect(result.optimizedCost).toBe(8.5);
  });

  it("does not apply routing when easy request share is zero", () => {
    const result = optimizeWorkload(workload, currentModel, {
      targetModel: cheaperModel,
      easyRequestSharePercent: 0,
    });
    expect(result.routingSavings).toBe(0);
  });

  it("routes all regular requests when easy request share is 100%", () => {
    const result = optimizeWorkload(workload, currentModel, {
      targetModel: cheaperModel,
      easyRequestSharePercent: 100,
    });
    expect(result.routingSavings).toBe(10.5);
    expect(result.optimizedCost).toBe(2);
  });

  it("uses standard pricing when batch prices are unavailable", () => {
    const result = optimizeWorkload(
      { ...workload, batchRequests: 500 },
      cheaperModel,
    );
    expect(result.batchSavings).toBe(0);
  });

  it("uses standard pricing if only one batch price is available", () => {
    const partialBatchModel: ModelPricing = {
      ...currentModel,
      batchOutputPricePerMillion: null,
    };

    const result = optimizeWorkload(
      { ...workload, batchRequests: 500 },
      partialBatchModel,
    );
    expect(result.batchSavings).toBe(0);
  });

  it("does not count cache savings when cache pricing is unavailable", () => {
    const result = optimizeWorkload(workload, cheaperModel);
    expect(result.cachingSavings).toBe(0);
    expect(result.optimizedCost).toBe(result.baselineCost);
  });

  it("keeps batch, routing, and caching savings mathematically consistent", () => {
    const result = optimizeWorkload(
      { ...workload, batchRequests: 300 },
      currentModel,
      {
        targetModel: cheaperModel,
        easyRequestSharePercent: 50,
      },
    );

    const combinedSavings =
      result.batchSavings + result.routingSavings + result.cachingSavings;

    expect(result.totalSavings).toBeCloseTo(combinedSavings, 10);
    expect(result.optimizedCost).toBeCloseTo(
      result.baselineCost - combinedSavings,
      10,
    );
  });

  // Existing validation tests

  it("rejects negative monthly requests", () => {
    expect(() =>
      optimizeWorkload({ ...workload, requestsPerMonth: -100 }, currentModel),
    ).toThrow("Requests per month");
  });

  it("rejects negative batch requests", () => {
    expect(() =>
      optimizeWorkload({ ...workload, batchRequests: -10 }, currentModel),
    ).toThrow("Batch requests");
  });

  it("rejects negative token counts", () => {
    expect(() =>
      optimizeWorkload({ ...workload, inputTokens: -100 }, currentModel),
    ).toThrow("Input tokens per request");
  });

  it("rejects models without standard pricing", () => {
    const unavailableModel: ModelPricing = {
      ...currentModel,
      inputPricePerMillion: null,
    };

    expect(() => optimizeWorkload(workload, unavailableModel)).toThrow(
      "Standard input/output pricing is unavailable",
    );
  });

  it("rejects invalid routing percentages", () => {
    expect(() =>
      optimizeWorkload(workload, currentModel, {
        targetModel: cheaperModel,
        easyRequestSharePercent: -10,
      }),
    ).toThrow("Easy request share");
  });

  it("does not apply committed capacity savings when share is zero", () => {
    const result = optimizeWorkload(
      { ...workload, committedCapacitySharePercent: 0 },
      currentModel,
    );
    expect(result.committedCapacitySavings).toBe(0);
  });

  it("applies a 20% discount when all regular usage uses committed capacity", () => {
    const result = optimizeWorkload(
      { ...workload, committedCapacitySharePercent: 100 },
      currentModel,
    );
    expect(result.committedCapacitySavings).toBeCloseTo(2.1, 10);
    expect(result.optimizedCost).toBeCloseTo(8.4, 10);
  });

  it("applies a proportional discount for partial committed capacity", () => {
    const result = optimizeWorkload(
      { ...workload, committedCapacitySharePercent: 50 },
      currentModel,
    );
    expect(result.committedCapacitySavings).toBeCloseTo(1.05, 10);
  });

  it("rejects negative committed capacity percentages", () => {
    expect(() =>
      optimizeWorkload(
        { ...workload, committedCapacitySharePercent: -10 },
        currentModel,
      ),
    ).toThrow();
  });

  // Additional Zod validation tests

  it("rejects repeated prefix percentages above 100", () => {
    expect(() =>
      optimizeWorkload(
        { ...workload, repeatedPrefixShare: 110 },
        currentModel,
      ),
    ).toThrow("Repeated prefix share");
  });

  it("rejects negative repeated prefix percentages", () => {
    expect(() =>
      optimizeWorkload(
        { ...workload, repeatedPrefixShare: -10 },
        currentModel,
      ),
    ).toThrow("Repeated prefix share");
  });

  it("rejects cache write percentages above 100", () => {
    expect(() =>
      optimizeWorkload(
        { ...workload, cacheWriteSharePercent: 110 },
        currentModel,
      ),
    ).toThrow("Cache write share");
  });

  it("rejects committed capacity percentages above 100", () => {
    expect(() =>
      optimizeWorkload(
        { ...workload, committedCapacitySharePercent: 110 },
        currentModel,
      ),
    ).toThrow("Committed capacity share");
  });

  it("rejects routing percentages above 100", () => {
    expect(() =>
      optimizeWorkload(workload, currentModel, {
        targetModel: cheaperModel,
        easyRequestSharePercent: 110,
      }),
    ).toThrow("Easy request share");
  });

  it("rejects batch requests exceeding monthly requests", () => {
    expect(() =>
      optimizeWorkload(
        { ...workload, batchRequests: 1500 },
        currentModel,
      ),
    ).toThrow("Batch requests cannot exceed total monthly requests");
  });

  it("rejects infinite monthly requests", () => {
    expect(() =>
      optimizeWorkload(
        { ...workload, requestsPerMonth: Infinity },
        currentModel,
      ),
    ).toThrow("Requests per month");
  });

  it("accepts zero monthly requests", () => {
    const result = optimizeWorkload(
      { ...workload, requestsPerMonth: 0, batchRequests: 0 },
      currentModel,
    );
    expect(result.baselineCost).toBe(0);
    expect(result.optimizedCost).toBe(0);
  });
});
