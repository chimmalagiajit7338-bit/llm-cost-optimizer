import type { Workload } from "./WorkloadForm";
import { modelPricing } from "../data/modelPricing";
import { BarChart3, Wallet, TrendingDown, AlertCircle } from "lucide-react";

interface ResultsDashboardProps {
  workloads: Workload[];
  onBack: () => void;
}

function ResultsDashboard({ workloads, onBack }: ResultsDashboardProps) {
  const pricingAvailable = modelPricing.length > 0;

  const metrics = [
    {
      title: "Current Monthly Spend",
      value: "—",
      icon: Wallet,
    },
    {
      title: "Optimized Monthly Spend",
      value: "—",
      icon: TrendingDown,
    },
    {
      title: "Monthly Savings",
      value: "—",
      icon: BarChart3,
    },
    {
      title: "Annual Savings",
      value: "—",
      icon: BarChart3,
    },
  ];

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-10 text-white">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <button
            onClick={onBack}
            className="mb-6 rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800"
          >
            ← Back to Workloads
          </button>
          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-blue-400">
            Meterline
          </p>
          <h1 className="text-3xl font-bold">Cost Optimization Dashboard</h1>
          <p className="mt-2 text-slate-400">
            Analyze your AI workload costs and optimization opportunities.
          </p>
        </div>

        <div className="mb-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((metric) => {
            const Icon = metric.icon;

            return (
              <div
                key={metric.title}
                className="rounded-xl border border-slate-800 bg-slate-900 p-5"
              >
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm text-slate-400">{metric.title}</p>
                  <Icon className="h-5 w-5 text-blue-400" />
                </div>
                <p className="text-3xl font-bold">{metric.value}</p>
              </div>
            );
          })}
        </div>

        {!pricingAvailable && (
          <div className="mb-8 flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-5">
            <AlertCircle className="h-6 w-6 shrink-0 text-amber-400" />
            <div>
              <h2 className="font-semibold text-amber-300">
                Pricing data not available yet
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Verified model pricing has not been added. Cost calculations
                will appear after official provider pricing is entered. No
                estimated prices or savings are being invented.
              </p>
            </div>
          </div>
        )}
        <section className="mb-8 rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-5 text-lg font-semibold">Workload Details</h2>

          <div className="space-y-4">
            {workloads.map((workload, index) => (
              <div
                key={workload.id}
                className="rounded-lg border border-slate-800 bg-slate-950 p-5"
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-semibold">Workload {index + 1}</h3>
                  <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs text-blue-400">
                    {workload.provider}
                  </span>
                </div>

                <p className="mb-4 text-sm text-slate-300">{workload.model}</p>

                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  <div>
                    <p className="text-xs text-slate-500">Monthly Requests</p>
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
                    <p className="text-xs text-slate-500">Task Type</p>
                    <p className="mt-1 font-semibold">{workload.taskType}</p>
                  </div>
                </div>

                <div className="mt-4 border-t border-slate-800 pt-3 text-sm text-slate-400">
                  Quality requirement: {workload.qualityRequirement}
                </div>
              </div>
            ))}
          </div>
        </section>
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="mb-4 text-lg font-semibold">Your Workloads</h2>
            <p className="text-3xl font-bold">{workloads.length}</p>
            <p className="mt-1 text-sm text-slate-400">
              Workload configurations submitted
            </p>
          </section>

          <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="mb-4 text-lg font-semibold">Optimization Status</h2>
            <p className="text-lg font-semibold text-amber-300">
              Awaiting verified pricing
            </p>
            <p className="mt-2 text-sm text-slate-400">
              Caching, batch processing, routing, and model recommendations will
              be calculated when pricing data is available.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}

export default ResultsDashboard;
