
import type { ModelPricing } from "../data/modelPricing";

export interface OptimizationWorkload {
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  repeatedPrefixShare: number;
  batchRequests: number;

  // Optional until the workload form collects this value.
  // Percentage of input tokens written to cache.
  cacheWriteSharePercent?: number;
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

function validateWorkload(
  workload: OptimizationWorkload,
): void {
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

  if (workload.cacheWriteSharePercent !== undefined) {
    validateNonNegative(
      workload.cacheWriteSharePercent,
      "Cache write share",
    );
  }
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

  const cacheReadShare =
    clamp(workload.repeatedPrefixShare, 0, 100) / 100;

  // Cache reads and writes cannot exceed total input tokens.
  const cacheWriteShare =
    clamp(
      workload.cacheWriteSharePercent ?? 0,
      0,
      100 - cacheReadShare * 100,
    ) / 100;

  const cacheReadTokens =
    totalInputTokens * cacheReadShare;

  const cacheWriteTokens =
    totalInputTokens * cacheWriteShare;

  const regularInputTokens =
    totalInputTokens -
    cacheReadTokens -
    cacheWriteTokens;

  // If a cache price is unavailable, use standard input pricing.
  const cacheReadPrice =
    model.cachedInputPricePerMillion ??
    model.inputPricePerMillion!;

  const cacheWritePrice =
    model.cacheWritePricePerMillion ??
    model.inputPricePerMillion!;

  validateNonNegative(
    cacheReadPrice,
    `${model.name} cached input price`,
  );

  validateNonNegative(
    cacheWritePrice,
    `${model.name} cache write price`,
  );

  const regularInputCost =
    (regularInputTokens / 1_000_000) *
    model.inputPricePerMillion!;

  const cacheReadCost =
    (cacheReadTokens / 1_000_000) *
    cacheReadPrice;

  const cacheWriteCost =
    (cacheWriteTokens / 1_000_000) *
    cacheWritePrice;

  const outputCost =
    (outputTokens / 1_000_000) *
    model.outputPricePerMillion!;

  return (
    regularInputCost +
    cacheReadCost +
    cacheWriteCost +
    outputCost
  );
}

function calculateBatchCost(
  requests: number,
  workload: OptimizationWorkload,
  model: ModelPricing,
): number {
  requireStandardPrices(model);

  const batchPricingAvailable =
    model.batchInputPricePerMillion != null &&
    model.batchOutputPricePerMillion != null;

  // Without both batch rates, use standard pricing.
  if (!batchPricingAvailable) {
    return calculateStandardCost(
      requests,
      workload,
      model,
    );
  }

  validateNonNegative(
    model.batchInputPricePerMillion!,
    `${model.name} batch input price`,
  );

  validateNonNegative(
    model.batchOutputPricePerMillion!,
    `${model.name} batch output price`,
  );

  const totalInputTokens =
    requests * workload.inputTokens;

  const outputTokens =
    requests * workload.outputTokens;

  const cacheReadShare =
    clamp(workload.repeatedPrefixShare, 0, 100) / 100;

  const cacheReadTokens =
    totalInputTokens * cacheReadShare;

  const regularInputTokens =
    totalInputTokens - cacheReadTokens;

  // Use the batch cached-input rate when supplied.
  // Otherwise, cached tokens use the regular batch input rate.
  const batchCachedPrice =
    model.batchCachedInputPricePerMillion ??
    model.batchInputPricePerMillion!;

  validateNonNegative(
    batchCachedPrice,
    `${model.name} batch cached input price`,
  );

  const regularInputCost =
    (regularInputTokens / 1_000_000) *
    model.batchInputPricePerMillion!;

  const cachedInputCost =
    (cacheReadTokens / 1_000_000) *
    batchCachedPrice;

  const outputCost =
    (outputTokens / 1_000_000) *
    model.batchOutputPricePerMillion!;

  return (
    regularInputCost +
    cachedInputCost +
    outputCost
  );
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

  const totalRequests =
    workload.requestsPerMonth;

  // Separate batch requests from regular requests.
  const batchRequests = clamp(
    workload.batchRequests,
    0,
    totalRequests,
  );

  const regularRequests =
    totalRequests - batchRequests;

  // Baseline: every request uses the current model
  // at standard input/output prices.
  const baselineCost =
    calculateStandardCost(
      totalRequests,
      workload,
      currentModel,
    );

  // Calculate batch requests independently.
  const standardBatchCost =
    calculateStandardCost(
      batchRequests,
      workload,
      currentModel,
    );

  const batchCost =
    calculateBatchCost(
      batchRequests,
      workload,
      currentModel,
    );

  const batchSavings =
    standardBatchCost - batchCost;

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

  // Calculate standard-price routing savings.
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

  // Apply caching to regular requests that stay
  // on the current model.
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

  // Apply caching to routed requests using
  // the target model's own cache pricing.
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
    originalRegularCost -
    remainingCachedCost +
    routedStandardCost -
    routedCachedCost;

  // Each request is counted exactly once:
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
