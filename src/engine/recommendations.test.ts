
import { describe, it, expect } from "vitest";
import { recommendCheapestModel } from "./recommendations";
import type { ModelPricing } from "../data/modelPricing";

const testModels: ModelPricing[] = [
  {
    id: "model-a",
    provider: "OpenAI",
    name: "Model A",
    tier: "Flagship",
    inputPricePerMillion: 5,
    outputPricePerMillion: 15,
    cachedInputPricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingSource: "Test fixture",
    lastVerified: "2026-12-18",
  },
  {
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
  },
];

describe("recommendCheapestModel", () => {
  it("selects the cheapest model", () => {
    const result = recommendCheapestModel(
      testModels,
      1_000_000,
      1_000_000,
    );

    expect(result?.model.name).toBe("Model B");
    expect(result?.estimatedMonthlyCost).toBe(3);
  });

  it("returns null when no models are available", () => {
    const result = recommendCheapestModel([], 1_000_000, 1_000_000);

    expect(result).toBeNull();
  });

  it("calculates the estimated cost correctly", () => {
    const result = recommendCheapestModel(
      testModels,
      1_000_000,
      1_000_000,
    );

    expect(result?.estimatedMonthlyCost).toBe(3);
  });
});
