
import type { Workload } from "./WorkloadForm";
import {
  modelPricing,
  type ModelPricing,
} from "../data/modelPricing";
import { optimizeWorkload } from "../engine/optimizationEngine";
import {
  recommendCheapestModel,
  type RecommendationQuality,
} from "../engine/recommendations";

import {
  BarChart3,
  Wallet,
  TrendingDown,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Cpu,
  Database,
  Layers,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

interface ResultsDashboardProps {
  workloads: Workload[];
  onBack: () => void;
}

interface WorkloadCalculation {
  workload: Workload;
  model: ModelPricing | null;
  baselineCost: number | null;
  optimizedCost: number | null;
  batchSavings: number;
  cachingSavings: number;
  routingSavings: number;
  routingConfigured: boolean;
  error?: string;
}

interface ModelOption {
  model: ModelPricing;
  monthlyCost: number;
}

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

function formatCurrency(value: number): string {
  return currency.format(value);
}

function hasStandardPricing(model: ModelPricing): boolean {
  return (
    model.inputPricePerMillion != null &&
    model.outputPricePerMillion != null &&
    model.pricingStatus !== "unavailable" &&
    Number.isFinite(model.inputPricePerMillion) &&
    Number.isFinite(model.outputPricePerMillion) &&
    model.inputPricePerMillion >= 0 &&
    model.outputPricePerMillion >= 0
  );
}

function getQualityTier(
  requirement: string,
): RecommendationQuality {
  const value = requirement.toLowerCase();

  if (value.includes("frontier") || value.includes("high")) {
    return "frontier";
  }

  if (
    value.includes("good") ||
    value.includes("balanced")
  ) {
    return "good-enough";
  }

  return "cheapest";
}

function getEligibleModels(
  workload: Workload,
): ModelOption[] {
  const monthlyInputTokens =
    workload.requestsPerMonth * workload.inputTokens;

  const monthlyOutputTokens =
    workload.requestsPerMonth * workload.outputTokens;

  if (
    !Number.isFinite(monthlyInputTokens) ||
    !Number.isFinite(monthlyOutputTokens) ||
    monthlyInputTokens < 0 ||
    monthlyOutputTokens < 0
  ) {
    return [];
  }

  const quality = getQualityTier(
    workload.qualityRequirement,
  );

  const eligible = modelPricing.filter((model) => {
    if (!hasStandardPricing(model)) return false;

    if (quality === "frontier") {
      return model.tier === "Flagship";
    }

    if (quality === "good-enough") {
      return (
        model.tier === "Flagship" ||
        model.tier === "Mid-tier"
      );
    }

    return true;
  });

  return eligible
    .map((model) => ({
      model,
      monthlyCost:
        (monthlyInputTokens / 1_000_000) *
          model.inputPricePerMillion! +
        (monthlyOutputTokens / 1_000_000) *
          model.outputPricePerMillion!,
    }))
    .sort((a, b) => a.monthlyCost - b.monthlyCost)
    .slice(0, 3);
}

function calculateWorkload(
  workload: Workload,
): WorkloadCalculation {
  const model = modelPricing.find(
    (item) =>
      item.provider === workload.provider &&
      item.name === workload.model,
  );

  if (!model) {
    return {
      workload,
      model: null,
      baselineCost: null,
      optimizedCost: null,
      batchSavings: 0,
      cachingSavings: 0,
      routingSavings: 0,
      routingConfigured: false,
      error:
        "Selected model was not found in the pricing database.",
    };
  }

  if (!hasStandardPricing(model)) {
    return {
      workload,
      model,
      baselineCost: null,
      optimizedCost: null,
      batchSavings: 0,
      cachingSavings: 0,
      routingSavings: 0,
      routingConfigured: false,
      error:
        "Complete standard input/output pricing is unavailable.",
    };
  }

  try {
    const targetModelId = workload.routingTargetModel ?? "";

    const targetModel = targetModelId
      ? modelPricing.find(
          (item) => item.id === targetModelId,
        )
      : undefined;

    const routingShare =
      workload.easyRequestSharePercent ?? 0;

    if (targetModelId && !targetModel) {
      throw new Error(
        "The selected routing target was not found in the pricing database.",
      );
    }

    if (
      targetModel &&
      !hasStandardPricing(targetModel)
    ) {
      throw new Error(
        `Complete standard pricing is unavailable for routing target ${targetModel.name}.`,
      );
    }

    if (
      routingShare > 0 &&
      !targetModel
    ) {
      throw new Error(
        "Select a routing target model before setting a routing percentage.",
      );
    }

    const result = optimizeWorkload(
      {
        requestsPerMonth: workload.requestsPerMonth,
        inputTokens: workload.inputTokens,
        outputTokens: workload.outputTokens,
        repeatedPrefixShare: workload.repeatedPrefixShare,
        batchRequests: workload.batchRequests,
        cacheWriteSharePercent:
          workload.cacheWriteSharePercent ?? 0,
      },
      model,
      targetModel && routingShare > 0
        ? {
            targetModel,
            easyRequestSharePercent: routingShare,
          }
        : undefined,
    );

    return {
      workload,
      model,
      baselineCost: result.baselineCost,
      optimizedCost: result.optimizedCost,
      batchSavings: result.batchSavings,
      cachingSavings: result.cachingSavings,
      routingSavings: result.routingSavings,
      routingConfigured: Boolean(
        targetModel && routingShare > 0,
      ),
    };
  } catch (error) {
    return {
      workload,
      model,
      baselineCost: null,
      optimizedCost: null,
      batchSavings: 0,
      cachingSavings: 0,
      routingSavings: 0,
      routingConfigured: false,
      error:
        error instanceof Error
          ? error.message
          : "Unable to calculate this workload.",
    };
  }
}

function ResultsDashboard({
  workloads,
  onBack,
}: ResultsDashboardProps) {
  const calculations = workloads.map(calculateWorkload);

  const validCalculations = calculations.filter(
    (item) =>
      item.baselineCost !== null &&
      item.optimizedCost !== null,
  );

  const excludedCount =
    calculations.length - validCalculations.length;

  const baselineTotal = validCalculations.reduce(
    (total, item) => total + (item.baselineCost ?? 0),
    0,
  );

  const optimizedTotal = validCalculations.reduce(
    (total, item) => total + (item.optimizedCost ?? 0),
    0,
  );

  const monthlySavings = baselineTotal - optimizedTotal;
  const annualSavings = monthlySavings * 12;

  const savingsPercent =
    baselineTotal > 0
      ? (monthlySavings / baselineTotal) * 100
      : 0;

  const batchSavings = validCalculations.reduce(
    (total, item) => total + item.batchSavings,
    0,
  );

  const cachingSavings = validCalculations.reduce(
    (total, item) => total + item.cachingSavings,
    0,
  );

  const routingSavings = validCalculations.reduce(
    (total, item) => total + item.routingSavings,
    0,
  );

  const routingConfiguredCount =
    validCalculations.filter(
      (item) => item.routingConfigured,
    ).length;

  const hasResults = validCalculations.length > 0;
  const isPartial = excludedCount > 0;

  const chartData = hasResults
    ? [
        {
          name: "Monthly cost",
          "Current cost": Number(baselineTotal.toFixed(4)),
          "Optimized cost": Number(optimizedTotal.toFixed(4)),
        },
      ]
    : [];

  const metrics = [
    {
      title: "Current Monthly Spend",
      value: hasResults
        ? formatCurrency(baselineTotal)
        : "—",
      icon: Wallet,
      description: "USD per month",
    },
    {
      title: "Optimized Monthly Spend",
      value: hasResults
        ? formatCurrency(optimizedTotal)
        : "—",
      icon: TrendingDown,
      description:
        "After calculated batch, cache and routing changes",
    },
    {
      title: "Monthly Savings",
      value: hasResults
        ? formatCurrency(monthlySavings)
        : "—",
      icon: BarChart3,
      description: hasResults
        ? `${savingsPercent.toFixed(1)}% estimated savings`
        : "No calculated savings yet",
    },
    {
      title: "Annual Savings",
      value: hasResults
        ? formatCurrency(annualSavings)
        : "—",
      icon: BarChart3,
      description: "Projected monthly savings × 12",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-10 text-white">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8">
          <button
            onClick={onBack}
            className="mb-6 flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Workloads
          </button>

          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-blue-400">
            Meterline
          </p>

          <h1 className="text-3xl font-bold">
            Cost Optimization Dashboard
          </h1>

          <p className="mt-2 text-slate-400">
            Analyze your AI workload costs and optimization opportunities.
          </p>

          <p className="mt-2 text-xs text-slate-500">
            All displayed costs are estimates in USD using the
            pricing records currently entered in the application.
          </p>
        </div>

        {/* Metrics */}
        <div className="mb-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((metric) => {
            const Icon = metric.icon;

            return (
              <div
                key={metric.title}
                className="rounded-xl border border-slate-800 bg-slate-900 p-5"
              >
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm text-slate-400">
                    {metric.title}
                  </p>
                  <Icon className="h-5 w-5 text-blue-400" />
                </div>

                <p className="text-2xl font-bold">
                  {metric.value}
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  {metric.description}
                </p>

                {isPartial && (
                  <p className="mt-2 text-xs text-amber-400">
                    Partial calculation
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Pricing warning */}
        {isPartial && (
          <div className="mb-8 flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-5">
            <AlertCircle className="h-6 w-6 shrink-0 text-amber-400" />

            <div>
              <h2 className="font-semibold text-amber-300">
                Some workload prices are unavailable
              </h2>

              <p className="mt-1 text-sm text-slate-300">
                {excludedCount} workload(s) could not be included
                in the totals because complete standard input/output
                pricing is unavailable or the calculation failed.
                The displayed totals cover only successfully
                calculated workloads.
              </p>
            </div>
          </div>
        )}

        {!hasResults && (
          <div className="mb-8 flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-5">
            <AlertCircle className="h-6 w-6 shrink-0 text-amber-400" />

            <div>
              <h2 className="font-semibold text-amber-300">
                No cost calculations available
              </h2>

              <p className="mt-1 text-sm text-slate-300">
                Check your selected models and pricing records.
                No missing prices are treated as zero.
              </p>
            </div>
          </div>
        )}

        {/* Cost chart */}
        <section className="mb-8 rounded-xl border border-slate-800 bg-slate-900 p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold">
              Monthly Cost Comparison
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Current cost compared with calculated optimization.
            </p>
          </div>

          {hasResults ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{
                    top: 10,
                    right: 20,
                    left: 10,
                    bottom: 5,
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#334155"
                  />

                  <XAxis
                    dataKey="name"
                    stroke="#94a3b8"
                  />

                  <YAxis
                    stroke="#94a3b8"
                    tickFormatter={(value) =>
                      `$${Number(value).toFixed(0)}`
                    }
                  />

                  <Tooltip
                    formatter={(value) =>
                      formatCurrency(Number(value))
                    }
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      border: "1px solid #334155",
                      borderRadius: "8px",
                      color: "#fff",
                    }}
                  />

                  <Legend />

                  <Bar
                    dataKey="Current cost"
                    fill="#64748b"
                    radius={[5, 5, 0, 0]}
                  />

                  <Bar
                    dataKey="Optimized cost"
                    fill="#3b82f6"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-12 text-center text-sm text-slate-500">
              The chart will appear when priced workloads are available.
            </p>
          )}
        </section>

        {/* Optimization breakdown */}
        <section className="mb-8 grid gap-6 md:grid-cols-3">

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <div className="mb-3 flex items-center gap-2 text-blue-400">
              <Database className="h-5 w-5" />
              <h2 className="font-semibold text-white">
                Caching Savings
              </h2>
            </div>

            <p className="text-2xl font-bold">
              {hasResults
                ? formatCurrency(cachingSavings)
                : "—"}
            </p>

            <p className="mt-2 text-xs text-slate-400">
              Includes cache-read and supplied cache-write estimates.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <div className="mb-3 flex items-center gap-2 text-blue-400">
              <Layers className="h-5 w-5" />
              <h2 className="font-semibold text-white">
                Batch Savings
              </h2>
            </div>

            <p className="text-2xl font-bold">
              {hasResults
                ? formatCurrency(batchSavings)
                : "—"}
            </p>

            <p className="mt-2 text-xs text-slate-400">
              Based on available batch and batch cached-input pricing.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <div className="mb-3 flex items-center gap-2 text-amber-400">
              <Cpu className="h-5 w-5" />
              <h2 className="font-semibold text-white">
                Model Routing Savings
              </h2>
            </div>

            <p className="text-2xl font-bold">
              {hasResults
                ? formatCurrency(routingSavings)
                : "—"}
            </p>

            <p className="mt-2 text-xs text-slate-400">
              {routingConfiguredCount > 0
                ? `${routingConfiguredCount} workload(s) using configured routing.`
                : "No routing targets and traffic splits configured."}
            </p>
          </div>
        </section>

        {/* Workload details */}
        <section className="mb-8 rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-5 text-lg font-semibold">
            Workload Details
          </h2>

          <div className="space-y-4">
            {calculations.map((calculation, index) => {
              const { workload } = calculation;

              return (
                <div
                  key={workload.id}
                  className="rounded-lg border border-slate-800 bg-slate-950 p-5"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-semibold">
                      Workload {index + 1}
                    </h3>

                    <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs text-blue-400">
                      {workload.provider}
                    </span>
                  </div>

                  <p className="mb-4 text-sm text-slate-300">
                    {workload.model}
                  </p>

                  <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                    <div>
                      <p className="text-xs text-slate-500">
                        Monthly Requests
                      </p>
                      <p className="mt-1 font-semibold">
                        {workload.requestsPerMonth.toLocaleString()}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Input Tokens / Request
                      </p>
                      <p className="mt-1 font-semibold">
                        {workload.inputTokens.toLocaleString()}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Output Tokens / Request
                      </p>
                      <p className="mt-1 font-semibold">
                        {workload.outputTokens.toLocaleString()}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Task Type
                      </p>
                      <p className="mt-1 font-semibold">
                        {workload.taskType}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-800 pt-3 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">
                        Quality Requirement
                      </p>
                      <p className="mt-1 text-slate-300">
                        {workload.qualityRequirement}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Current Monthly Cost
                      </p>
                      <p className="mt-1 font-semibold text-white">
                        {calculation.baselineCost !== null
                          ? formatCurrency(calculation.baselineCost)
                          : "Unavailable"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-800 pt-3 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">
                        Cache-read share
                      </p>
                      <p className="mt-1 text-slate-300">
                        {workload.repeatedPrefixShare}%
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Cache-write share
                      </p>
                      <p className="mt-1 text-slate-300">
                        {workload.cacheWriteSharePercent ?? 0}%
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Batch requests
                      </p>
                      <p className="mt-1 text-slate-300">
                        {workload.batchRequests.toLocaleString()}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Routing share
                      </p>
                      <p className="mt-1 text-slate-300">
                        {workload.easyRequestSharePercent ?? 0}%
                      </p>
                    </div>
                  </div>

                  {calculation.routingConfigured && (
                    <p className="mt-3 text-xs text-blue-300">
                      Routing target:{" "}
                      {
                        modelPricing.find(
                          (item) =>
                            item.id === workload.routingTargetModel,
                        )?.name
                      }
                    </p>
                  )}

                  {calculation.error && (
                    <p className="mt-3 flex items-center gap-2 text-xs text-amber-400">
                      <AlertCircle className="h-4 w-4" />
                      {calculation.error}
                    </p>
                  )}

                  {!calculation.error && (
                    <p className="mt-3 flex items-center gap-2 text-xs text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      Cost calculation completed
                    </p>
                  )}

                  {/* Model recommendations */}
                  <div className="mt-5 border-t border-slate-800 pt-4">
                    <h4 className="mb-3 text-sm font-semibold text-blue-300">
                      Top Model Recommendations
                    </h4>

                    {(() => {
                      const recommendations =
                        getEligibleModels(workload);

                      const monthlyInputTokens =
                        workload.requestsPerMonth *
                        workload.inputTokens;

                      const monthlyOutputTokens =
                        workload.requestsPerMonth *
                        workload.outputTokens;

                      const quality = getQualityTier(
                        workload.qualityRequirement,
                      );

                      const cheapest = recommendCheapestModel(
                        modelPricing,
                        monthlyInputTokens,
                        monthlyOutputTokens,
                        quality,
                      );

                      if (recommendations.length === 0) {
                        return (
                          <p className="text-xs text-slate-500">
                            No eligible models with complete standard pricing.
                          </p>
                        );
                      }

                      return (
                        <div className="space-y-2">
                          {recommendations.map(
                            (option, optionIndex) => (
                              <div
                                key={option.model.id}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-900 px-4 py-3"
                              >
                                <div>
                                  <p className="text-sm font-medium">
                                    {optionIndex + 1}.{" "}
                                    {option.model.name}
                                  </p>

                                  <p className="mt-1 text-xs text-slate-500">
                                    {option.model.provider} ·{" "}
                                    {option.model.tier}
                                    {option.model.name === workload.model
                                      ? " · Currently selected"
                                      : ""}
                                  </p>
                                </div>

                                <div className="text-right">
                                  <p className="text-sm font-semibold text-emerald-400">
                                    {formatCurrency(option.monthlyCost)}
                                  </p>

                                  {cheapest?.model.id ===
                                    option.model.id && (
                                    <p className="text-xs text-blue-400">
                                      Cheapest eligible
                                    </p>
                                  )}
                                </div>
                              </div>
                            ),
                          )}
                        </div>
                      );
                    })()}

                    <p className="mt-3 text-xs text-slate-500">
                      Recommendations use standard token prices and
                      the selected tier requirement. They are estimates,
                      not guaranteed quality benchmarks. Caching and
                      batch discounts are not included in these model
                      comparisons.
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Summary */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="mb-4 text-lg font-semibold">
              Your Workloads
            </h2>

            <p className="text-3xl font-bold">
              {workloads.length}
            </p>

            <p className="mt-1 text-sm text-slate-400">
              Workload configurations submitted
            </p>

            <p className="mt-3 text-xs text-slate-500">
              {validCalculations.length} calculated ·{" "}
              {excludedCount} excluded from cost totals
            </p>
          </section>

          <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="mb-4 text-lg font-semibold">
              Optimization Status
            </h2>

            {hasResults ? (
              <>
                <p className="text-lg font-semibold text-emerald-400">
                  Cost calculations available
                </p>

                <p className="mt-2 text-sm text-slate-400">
                  Batch, caching and configured routing calculations
                  are included where applicable.
                </p>
              </>
            ) : (
              <>
                <p className="text-lg font-semibold text-amber-300">
                  Awaiting usable pricing
                </p>

                <p className="mt-2 text-sm text-slate-400">
                  Add complete standard input/output pricing for
                  the selected models to calculate workload costs.
                </p>
              </>
            )}
          </section>
        </div>

      </div>
    </main>
  );
}

export default ResultsDashboard;
