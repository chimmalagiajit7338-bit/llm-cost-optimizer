
import type { ModelPricing } from "../data/modelPricing";

export interface ModelRecommendation {
  model: ModelPricing;
  estimatedMonthlyCost: number;
}

export function recommendCheapestModel(
  models: ModelPricing[],
  monthlyInputTokens: number,
  monthlyOutputTokens: number,
): ModelRecommendation | null {
  // Exclude models without complete standard pricing.
  const pricedModels = models.filter(
    (model) =>
      model.inputPricePerMillion !== null &&
      model.inputPricePerMillion !== undefined &&
      model.outputPricePerMillion !== null &&
      model.outputPricePerMillion !== undefined &&
      model.pricingStatus !== "unavailable",
  );

  if (pricedModels.length === 0) {
    return null;
  }

  const recommendations: ModelRecommendation[] = pricedModels.map(
    (model) => {
      const inputCost =
        (monthlyInputTokens / 1_000_000) *
        model.inputPricePerMillion!;

      const outputCost =
        (monthlyOutputTokens / 1_000_000) *
        model.outputPricePerMillion!;

      return {
        model,
        estimatedMonthlyCost: inputCost + outputCost,
      };
    },
  );

  recommendations.sort(
    (a, b) => a.estimatedMonthlyCost - b.estimatedMonthlyCost,
  );

  return recommendations[0];
}
