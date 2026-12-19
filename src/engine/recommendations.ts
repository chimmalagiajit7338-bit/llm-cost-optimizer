
import type { ModelPricing } from "../data/modelPricing";

export type RecommendationQuality =
  | "frontier"
  | "good-enough"
  | "cheapest";

export interface ModelRecommendation {
  model: ModelPricing;
  estimatedMonthlyCost: number;
}

/**
 * Returns true when a model has complete standard input/output pricing.
 */
function hasCompletePricing(model: ModelPricing): boolean {
  return (
    model.inputPricePerMillion !== null &&
    model.inputPricePerMillion !== undefined &&
    model.outputPricePerMillion !== null &&
    model.outputPricePerMillion !== undefined &&
    model.pricingStatus !== "unavailable" &&
    Number.isFinite(model.inputPricePerMillion) &&
    Number.isFinite(model.outputPricePerMillion) &&
    model.inputPricePerMillion >= 0 &&
    model.outputPricePerMillion >= 0
  );
}

/**
 * Filters models according to the requested model tier.
 *
 * These are tier-based filters, not guaranteed quality benchmarks.
 */
function matchesQualityRequirement(
  model: ModelPricing,
  quality: RecommendationQuality,
): boolean {
  switch (quality) {
    case "frontier":
      return model.tier === "Flagship";

    case "good-enough":
      return (
        model.tier === "Flagship" ||
        model.tier === "Mid-tier"
      );

    case "cheapest":
      return true;

    default:
      return false;
  }
}

/**
 * Calculates estimated monthly cost using standard input/output prices.
 * Caching and batch discounts are not included in this estimate.
 */
function calculateEstimatedCost(
  model: ModelPricing,
  monthlyInputTokens: number,
  monthlyOutputTokens: number,
): number {
  const inputCost =
    (monthlyInputTokens / 1_000_000) *
    model.inputPricePerMillion!;

  const outputCost =
    (monthlyOutputTokens / 1_000_000) *
    model.outputPricePerMillion!;

  return inputCost + outputCost;
}

/**
 * Finds the cheapest eligible model for the supplied token workload.
 *
 * The quality parameter is optional to preserve compatibility
 * with existing calls that provide only three arguments.
 */
export function recommendCheapestModel(
  models: ModelPricing[],
  monthlyInputTokens: number,
  monthlyOutputTokens: number,
  quality: RecommendationQuality = "cheapest",
): ModelRecommendation | null {
  if (
    !Number.isFinite(monthlyInputTokens) ||
    !Number.isFinite(monthlyOutputTokens) ||
    monthlyInputTokens < 0 ||
    monthlyOutputTokens < 0
  ) {
    throw new RangeError(
      "Monthly input and output tokens must be valid non-negative numbers.",
    );
  }

  const eligibleModels = models.filter(
    (model) =>
      hasCompletePricing(model) &&
      matchesQualityRequirement(model, quality),
  );

  if (eligibleModels.length === 0) {
    return null;
  }

  const recommendations: ModelRecommendation[] =
    eligibleModels.map((model) => ({
      model,
      estimatedMonthlyCost: calculateEstimatedCost(
        model,
        monthlyInputTokens,
        monthlyOutputTokens,
      ),
    }));

  recommendations.sort((a, b) => {
    const costDifference =
      a.estimatedMonthlyCost - b.estimatedMonthlyCost;

    if (costDifference !== 0) {
      return costDifference;
    }

    return a.model.name.localeCompare(b.model.name);
  });

  return recommendations[0];
}
