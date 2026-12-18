import type { ModelPricing } from "../data/modelPricing";

export interface OptimizationWorkload {
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  repeatedPrefixShare: number;
  batchRequests: number;
}

export interface RoutingOptions {
  targetModel: ModelPricing;
  easyRequestSharePercent: number;
}

export interface OptimizationResult {
  baselineCost: number;
  optimizedCost: number;
  totalSavings: number;
  savingsPercent: number;
  batchSavings: number;
  routingSavings: number;
  cachingSavings: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function requireStandardPrices(model: ModelPricing): void {
  if (
    model.inputPricePerMillion == null ||
    model.outputPricePerMillion == null
  ) {
    throw new Error(
      `Standard input/output pricing is unavailable for ${model.name}.`,
    );
  }
}

function calculateStandardCost(
  requests: number,
  workload: OptimizationWorkload,
  model: ModelPricing,
): number {
  requireStandardPrices(model);

  const inputTokens = requests * workload.inputTokens;
  const outputTokens = requests * workload.outputTokens;

  return (
    (inputTokens / 1_000_000) * model.inputPricePerMillion! +
    (outputTokens / 1_000_000) * model.outputPricePerMillion!
  );
}

function calculateCachedCost(
  requests: number,
  workload: OptimizationWorkload,
  model: ModelPricing,
): number {
  requireStandardPrices(model);

  const totalInputTokens = requests * workload.inputTokens;
  const outputTokens = requests * workload.outputTokens;

  const repeatedShare =
    clamp(workload.repeatedPrefixShare, 0, 100) / 100;

  const cachedTokens = totalInputTokens * repeatedShare;
  const regularTokens = totalInputTokens - cachedTokens;

  // If the provider has no cache price, use the normal input price.
  const cachedPrice =
    model.cachedInputPricePerMillion ??
    model.inputPricePerMillion!;

  const inputCost =
    (regularTokens / 1_000_000) * model.inputPricePerMillion! +
    (cachedTokens / 1_000_000) * cachedPrice;

  const outputCost =
    (outputTokens / 1_000_000) * model.outputPricePerMillion!;

  return inputCost + outputCost;
}

export function optimizeWorkload(
  workload: OptimizationWorkload,
  currentModel: ModelPricing,
  routing?: RoutingOptions,
): OptimizationResult {
  requireStandardPrices(currentModel);

  if (routing) {
    requireStandardPrices(routing.targetModel);
  }

  const totalRequests = Math.max(0, workload.requestsPerMonth);

  // Batch requests are handled separately from regular requests.
  const batchRequests = clamp(
    workload.batchRequests,
    0,
    totalRequests,
  );

  const regularRequests = totalRequests - batchRequests;

  const baselineCost = calculateStandardCost(
    totalRequests,
    workload,
    currentModel,
  );

  // Use batch pricing only when both batch rates are available.
  const batchPricingAvailable =
    currentModel.batchInputPricePerMillion != null &&
    currentModel.batchOutputPricePerMillion != null;

  const batchCost = batchPricingAvailable
    ? (batchRequests * workload.inputTokens / 1_000_000) *
        currentModel.batchInputPricePerMillion! +
      (batchRequests * workload.outputTokens / 1_000_000) *
        currentModel.batchOutputPricePerMillion!
    : calculateStandardCost(batchRequests, workload, currentModel);

  const batchSavings =
    calculateStandardCost(batchRequests, workload, currentModel) -
    batchCost;

  // Routing applies only to regular requests, not batch requests.
  const easyShare = routing
    ? clamp(routing.easyRequestSharePercent, 0, 100) / 100
    : 0;

  const routedRequests = routing
    ? regularRequests * easyShare
    : 0;

  const remainingRequests = regularRequests - routedRequests;

  const routingSavings = routing
    ? calculateStandardCost(
        routedRequests,
        workload,
        currentModel,
      ) -
      calculateStandardCost(
        routedRequests,
        workload,
        routing.targetModel,
      )
    : 0;

  // Caching applies to the remaining regular requests after routing.
  const originalRegularCost = calculateStandardCost(
    remainingRequests,
    workload,
    currentModel,
  );

  const remainingCachedCost = calculateCachedCost(
    remainingRequests,
    workload,
    currentModel,
  );

  const routedCachedCost = routing
    ? calculateCachedCost(
        routedRequests,
        workload,
        routing.targetModel,
      )
    : 0;

  const cachingSavings =
    originalRegularCost -
    remainingCachedCost +
    (routing
      ? calculateStandardCost(
          routedRequests,
          workload,
          routing.targetModel,
        ) - routedCachedCost
      : 0);

  // Each request is counted in exactly one group:
  // batch, routed regular, or remaining regular.
  const optimizedCost =
    batchCost + remainingCachedCost + routedCachedCost;

  const totalSavings = baselineCost - optimizedCost;

  const savingsPercent =
    baselineCost > 0
      ? (totalSavings / baselineCost) * 100
      : 0;

  return {
    baselineCost,
    optimizedCost,
    totalSavings,
    savingsPercent,
    batchSavings,
    routingSavings,
    cachingSavings,
  };
}