import { z } from "zod";
import type { ModelPricing } from "../data/modelPricing";

export interface OptimizationWorkload {
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  repeatedPrefixShare: number;
  batchRequests: number;
  cacheWriteSharePercent?: number;
  committedCapacitySharePercent?: number;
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
  committedCapacitySavings: number;
}

const COMMITTED_CAPACITY_DISCOUNT = 0.2;

const percentageSchema = z.number().finite().min(0).max(100);

const workloadSchema = z
  .object({
    requestsPerMonth: z.number().finite().nonnegative(),
    inputTokens: z.number().finite().nonnegative(),
    outputTokens: z.number().finite().nonnegative(),
    repeatedPrefixShare: percentageSchema,
    batchRequests: z.number().finite().nonnegative(),
    cacheWriteSharePercent: percentageSchema.optional(),
    committedCapacitySharePercent: percentageSchema.optional(),
  })
  .refine((workload) => workload.batchRequests <= workload.requestsPerMonth, {
    message: "Batch requests cannot exceed total monthly requests.",
    path: ["batchRequests"],
  });

const routingSchema = z.object({
  easyRequestSharePercent: percentageSchema,
});

function validateNonNegative(value: number, fieldName: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${fieldName} must be a valid non-negative number.`);
  }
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

  validateNonNegative(model.inputPricePerMillion, `${model.name} input price`);
  validateNonNegative(
    model.outputPricePerMillion,
    `${model.name} output price`,
  );
}

function validateWorkload(workload: OptimizationWorkload): void {
  const result = workloadSchema.safeParse(workload);

  if (!result.success) {
    const fieldNames: Record<string, string> = {
      requestsPerMonth: "Requests per month",
      inputTokens: "Input tokens per request",
      outputTokens: "Output tokens per request",
      repeatedPrefixShare: "Repeated prefix share",
      batchRequests: "Batch requests",
      cacheWriteSharePercent: "Cache write share",
      committedCapacitySharePercent: "Committed capacity share",
    };

    const firstIssue = result.error.issues[0];
    const field = String(firstIssue.path[0] ?? "");

    throw new Error(`${fieldNames[field] ?? field}: ${firstIssue.message}`);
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

  const cacheReadShare = clamp(workload.repeatedPrefixShare, 0, 100) / 100;

  const cacheWriteShare =
    clamp(workload.cacheWriteSharePercent ?? 0, 0, 100 - cacheReadShare * 100) /
    100;

  const cacheReadTokens = totalInputTokens * cacheReadShare;
  const cacheWriteTokens = totalInputTokens * cacheWriteShare;

  const regularInputTokens =
    totalInputTokens - cacheReadTokens - cacheWriteTokens;

  const cacheReadPrice =
    model.cachedInputPricePerMillion ?? model.inputPricePerMillion!;

  const cacheWritePrice =
    model.cacheWritePricePerMillion ?? model.inputPricePerMillion!;

  validateNonNegative(cacheReadPrice, `${model.name} cached input price`);
  validateNonNegative(cacheWritePrice, `${model.name} cache write price`);

  const regularInputCost =
    (regularInputTokens / 1_000_000) * model.inputPricePerMillion!;

  const cacheReadCost = (cacheReadTokens / 1_000_000) * cacheReadPrice;

  const cacheWriteCost = (cacheWriteTokens / 1_000_000) * cacheWritePrice;

  const outputCost = (outputTokens / 1_000_000) * model.outputPricePerMillion!;

  return regularInputCost + cacheReadCost + cacheWriteCost + outputCost;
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

  if (!batchPricingAvailable) {
    return calculateStandardCost(requests, workload, model);
  }

  validateNonNegative(
    model.batchInputPricePerMillion!,
    `${model.name} batch input price`,
  );

  validateNonNegative(
    model.batchOutputPricePerMillion!,
    `${model.name} batch output price`,
  );

  const totalInputTokens = requests * workload.inputTokens;
  const outputTokens = requests * workload.outputTokens;

  const cacheReadShare = clamp(workload.repeatedPrefixShare, 0, 100) / 100;

  const cacheReadTokens = totalInputTokens * cacheReadShare;
  const regularInputTokens = totalInputTokens - cacheReadTokens;

  const batchCachedPrice =
    model.batchCachedInputPricePerMillion ?? model.batchInputPricePerMillion!;

  validateNonNegative(
    batchCachedPrice,
    `${model.name} batch cached input price`,
  );

  const regularInputCost =
    (regularInputTokens / 1_000_000) * model.batchInputPricePerMillion!;

  const cachedInputCost = (cacheReadTokens / 1_000_000) * batchCachedPrice;

  const outputCost =
    (outputTokens / 1_000_000) * model.batchOutputPricePerMillion!;

  return regularInputCost + cachedInputCost + outputCost;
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

    const routingResult = routingSchema.safeParse({
      easyRequestSharePercent: routing.easyRequestSharePercent,
    });

    if (!routingResult.success) {
      throw new Error(
        `Easy request share: ${routingResult.error.issues[0].message}`,
      );
    }
  }

  const totalRequests = workload.requestsPerMonth;

  const batchRequests = clamp(workload.batchRequests, 0, totalRequests);

  const regularRequests = totalRequests - batchRequests;

  const baselineCost = calculateStandardCost(
    totalRequests,
    workload,
    currentModel,
  );

  const standardBatchCost = calculateStandardCost(
    batchRequests,
    workload,
    currentModel,
  );

  const batchCost = calculateBatchCost(batchRequests, workload, currentModel);

  const batchSavings = standardBatchCost - batchCost;

  const easyShare = routing
    ? clamp(routing.easyRequestSharePercent, 0, 100) / 100
    : 0;

  const routedRequests = routing ? regularRequests * easyShare : 0;

  const remainingRequests = regularRequests - routedRequests;

  const routingSavings = routing
    ? calculateStandardCost(routedRequests, workload, currentModel) -
      calculateStandardCost(routedRequests, workload, routing.targetModel)
    : 0;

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

  const routedStandardCost = routing
    ? calculateStandardCost(routedRequests, workload, routing.targetModel)
    : 0;

  const routedCachedCost = routing
    ? calculateCachedCost(routedRequests, workload, routing.targetModel)
    : 0;

  const cachingSavings =
    originalRegularCost -
    remainingCachedCost +
    routedStandardCost -
    routedCachedCost;

  // Calculate regular usage after routing and caching.
  const regularOptimizedCost = remainingCachedCost + routedCachedCost;

  // Apply the assumed 20% discount to the selected share
  // of regular usage. Batch requests are kept separate.
  const committedCapacityShare =
    clamp(workload.committedCapacitySharePercent ?? 0, 0, 100) / 100;

  const committedCapacitySavings =
    regularOptimizedCost * committedCapacityShare * COMMITTED_CAPACITY_DISCOUNT;

  const optimizedCost =
    batchCost + regularOptimizedCost - committedCapacitySavings;

  const totalSavings = baselineCost - optimizedCost;

  const savingsPercent =
    baselineCost > 0 ? (totalSavings / baselineCost) * 100 : 0;

  return {
    baselineCost,
    optimizedCost,
    totalSavings,
    savingsPercent,
    batchSavings,
    routingSavings,
    cachingSavings,
    committedCapacitySavings,
  };
}
