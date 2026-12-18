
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

function validateNonNegative(
  value: number,
  fieldName: string,
): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(
      `${fieldName} must be a valid non-negative number.`,
    );
  }
}

function clamp(
  value: number,
  min: number,
  max: number,
): number {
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

  validateNonNegative(
    model.inputPricePerMillion,
    `${model.name} input price`,
  );

  validateNonNegative(
    model.outputPricePerMillion,
    `${model.name} output price`,
  );
}

function validateWorkload(workload: OptimizationWorkload): void {
  validateNonNegative(
    workload.requestsPerMonth,
    "Requests per month",
  );

  validateNonNegative(
    workload.inputTokens,
    "Input tokens per request",
  );

  validateNonNegative(
    workload.outputTokens,
    "Output tokens per request",
  );

  validateNonNegative(
    workload.repeatedPrefixShare,
    "Repeated prefix share",
  );

  validateNonNegative(
    workload.batchRequests,
    "Batch requests",
  );
}

function calculateStandardCost(
  requests: number,
  workload: OptimizationWorkload,
  model: ModelPricing,
): number {
  requireStandardPrices(model);

  const inputTokens =
    requests * workload.inputTokens;

  const outputTokens =
    requests * workload.outputTokens;

  return (
    (inputTokens / 1_000_000) *
      model.inputPricePerMillion! +
    (outputTokens / 1_000_000) *
      model.outputPricePerMillion!
  );
}

function calculateCachedCost(
  requests: number,
  workload: OptimizationWorkload,
  model: ModelPricing,
): number {
  requireStandardPrices(model);

  const totalInputTokens =
    requests * workload.inputTokens;

  const outputTokens =
    requests * workload.outputTokens;

  const repeatedShare =
    clamp(workload.repeatedPrefixShare, 0, 100) / 100;

  const cachedTokens =
    totalInputTokens * repeatedShare;

  const regularTokens =
    totalInputTokens - cachedTokens;

  // Fall back to standard input pricing if cache pricing
  // is not available for this model.
  const cachedPrice =
    model.cachedInputPricePerMillion ??
    model.inputPricePerMillion!;

  validateNonNegative(
    cachedPrice,
    `${model.name} cached input price`,
  );

  const inputCost =
    (regularTokens / 1_000_000) *
      model.inputPricePerMillion! +
    (cachedTokens / 1_000_000) * cachedPrice;

  const outputCost =
    (outputTokens / 1_000_000) *
    model.outputPricePerMillion!;

  return inputCost + outputCost;
}

export function optimizeWorkload(
  workload: OptimizationWorkload,
  currentModel: ModelPricing,
  routing?: RoutingOptions,
): OptimizationResult {
  validateWorkload(workload);
  requireStandardPrices(currentModel);

  if (routing) {
    requireStandardPrices(routing.targetModel);

    validateNonNegative(
      routing.easyRequestSharePercent,
      "Easy request share",
    );
  }

  const totalRequests = workload.requestsPerMonth;

  // Separate batch requests from regular requests.
  const batchRequests = clamp(
    workload.batchRequests,
    0,
    totalRequests,
  );

  const regularRequests =
    totalRequests - batchRequests;

  // Baseline: all requests use the current model
  // at standard pricing.
  const baselineCost = calculateStandardCost(
    totalRequests,
    workload,
    currentModel,
  );

  // Apply batch pricing only when BOTH batch rates exist.
  const batchPricingAvailable =
    currentModel.batchInputPricePerMillion != null &&
    currentModel.batchOutputPricePerMillion != null;

  let batchCost: number;

  if (batchPricingAvailable) {
    validateNonNegative(
      currentModel.batchInputPricePerMillion!,
      "Batch input price",
    );

    validateNonNegative(
      currentModel.batchOutputPricePerMillion!,
      "Batch output price",
    );

    batchCost =
      (batchRequests * workload.inputTokens / 1_000_000) *
        currentModel.batchInputPricePerMillion! +
      (batchRequests * workload.outputTokens / 1_000_000) *
        currentModel.batchOutputPricePerMillion!;
  } else {
    // Missing batch rates: use standard pricing.
    batchCost = calculateStandardCost(
      batchRequests,
      workload,
      currentModel,
    );
  }

  const batchSavings =
    calculateStandardCost(
      batchRequests,
      workload,
      currentModel,
    ) - batchCost;

  // Routing applies only to regular requests.
  const easyShare = routing
    ? clamp(
        routing.easyRequestSharePercent,
        0,
        100,
      ) / 100
    : 0;

  const routedRequests = routing
    ? regularRequests * easyShare
    : 0;

  const remainingRequests =
    regularRequests - routedRequests;

  // Calculate savings from routing independently.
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

  // Apply caching to the remaining regular requests.
  const originalRegularCost =
    calculateStandardCost(
      remainingRequests,
      workload,
      currentModel,
    );

  const remainingCachedCost =
    calculateCachedCost(
      remainingRequests,
      workload,
      currentModel,
    );

  // Caching also applies to routed requests,
  // using the target model's cache pricing.
  const routedStandardCost = routing
    ? calculateStandardCost(
        routedRequests,
        workload,
        routing.targetModel,
      )
    : 0;

  const routedCachedCost = routing
    ? calculateCachedCost(
        routedRequests,
        workload,
        routing.targetModel,
      )
    : 0;

  const cachingSavings =
    originalRegularCost - remainingCachedCost +
    routedStandardCost - routedCachedCost;

  // Each request belongs to exactly one group:
  // batch, routed regular, or remaining regular.
  const optimizedCost =
    batchCost +
    remainingCachedCost +
    routedCachedCost;

  const totalSavings =
    baselineCost - optimizedCost;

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
