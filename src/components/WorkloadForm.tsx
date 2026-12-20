
import { useState } from "react";
import type { FormEvent } from "react";
import { Plus, Trash2, ArrowRight, ArrowLeft, Save } from "lucide-react";
import { modelPricing } from "../data/modelPricing";
import "./WorkloadForm.css";

export type Workload = {
  id: number;
  provider: string;
  model: string;
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  taskType: string;
  qualityRequirement: string;
  repeatedPrefixShare: number;
  batchRequests: number;
  cacheWriteSharePercent?: number;
  routingTargetModel?: string;
  easyRequestSharePercent?: number;
  committedCapacitySharePercent?: number;
};

const STORAGE_KEY = "llm-cost-optimizer-workloads";

const providers = [...new Set(modelPricing.map((model) => model.provider))];

const routableModels = modelPricing.filter(
  (model) =>
    model.inputPricePerMillion != null &&
    model.outputPricePerMillion != null &&
    model.pricingStatus !== "unavailable",
);

const createWorkload = (id: number): Workload => ({
  id,
  provider: "",
  model: "",
  requestsPerMonth: 10000,
  inputTokens: 1000,
  outputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good-enough",
  repeatedPrefixShare: 0,
  batchRequests: 0,
  cacheWriteSharePercent: 0,
  routingTargetModel: "",
  easyRequestSharePercent: 0,
  committedCapacitySharePercent: 0,
});

function loadWorkloads(): Workload[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      const parsed: unknown = JSON.parse(saved);

      if (
        Array.isArray(parsed) &&
        parsed.length > 0 &&
        parsed.every(
          (item) =>
            typeof item === "object" &&
            item !== null &&
            typeof item.id === "number" &&
            typeof item.provider === "string" &&
            typeof item.model === "string",
        )
      ) {
        return (parsed as Workload[]).map((item) => ({
          ...item,
          cacheWriteSharePercent: item.cacheWriteSharePercent ?? 0,
          routingTargetModel: item.routingTargetModel ?? "",
          easyRequestSharePercent: item.routingTargetModel
            ? (item.easyRequestSharePercent ?? 0)
            : 0,
          committedCapacitySharePercent:
            item.committedCapacitySharePercent ?? 0,
        }));
      }
    }
  } catch {
    console.warn("Could not restore saved workloads.");
  }

  return [createWorkload(1)];
}

function WorkloadForm({
  onAnalyze,
}: {
  onAnalyze: (workloads: Workload[]) => void;
}) {
  const [workloads, setWorkloads] = useState<Workload[]>(loadWorkloads);
  const [aiDescription, setAiDescription] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [inferredFields, setInferredFields] = useState<string[]>([]);
  const [saveMessage, setSaveMessage] = useState(
    "Your changes are saved automatically.",
  );

  // Update React state and persist the latest workloads immediately.
  const saveWorkloads = (updatedWorkloads: Workload[]) => {
    setWorkloads(updatedWorkloads);

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedWorkloads),
      );
      setSaveMessage("Your changes are saved automatically.");
    } catch {
      setSaveMessage("Unable to save data in this browser.");
    }
  };

  const updateWorkload = (
    id: number,
    field: keyof Workload,
    value: string | number,
  ) => {
    const updatedWorkloads = workloads.map((workload) =>
      workload.id === id ? { ...workload, [field]: value } : workload,
    );

    saveWorkloads(updatedWorkloads);
  };

  const addWorkload = () => {
    const nextId = Math.max(0, ...workloads.map((item) => item.id)) + 1;

    saveWorkloads([...workloads, createWorkload(nextId)]);
  };

  const removeWorkload = (id: number) => {
    saveWorkloads(workloads.filter((workload) => workload.id !== id));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onAnalyze(workloads);
  };

  const handleAIIntake = async () => {
    if (!aiDescription.trim()) {
      setAiError("Please describe your AI workload first.");
      return;
    }

    setAiLoading(true);
    setAiError("");
    setInferredFields([]);

    try {
      const response = await fetch("http://localhost:3001/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: aiDescription }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "AI extraction failed.");
      }

      if (!Array.isArray(data.workloads) || data.workloads.length === 0) {
        throw new Error("No workloads were extracted.");
      }

      const extracted: Workload[] = data.workloads.map(
        (
          item: Omit<Workload, "id"> & { inferredFields?: string[] },
          index: number,
        ) => ({
          ...item,
          id: Date.now() + index,
          cacheWriteSharePercent: 0,
          routingTargetModel: "",
          easyRequestSharePercent: 0,
          committedCapacitySharePercent: 0,
        }),
      );

      saveWorkloads(extracted);

      const fields: string[] = [];

      for (const item of data.workloads as Array<{
        inferredFields?: unknown;
      }>) {
        if (Array.isArray(item.inferredFields)) {
          fields.push(
            ...item.inferredFields.filter(
              (field): field is string => typeof field === "string",
            ),
          );
        }
      }

      setInferredFields([...new Set(fields)]);
    } catch (error) {
      setAiError(
        error instanceof Error
          ? error.message
          : "AI failed. Please enter workloads manually.",
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="workload-page">
      <div className="workload-container">
        <a href="/" className="back-link">
          <ArrowLeft size={16} />
          Back to home
        </a>

        <div className="workload-heading">
          <span className="workload-eyebrow">LLM COST ANALYZER</span>

          <h1>Describe your AI workloads</h1>

          <p>
            Add the models and usage patterns behind your AI application.
            We'll use these details to estimate your monthly costs.
          </p>

          <div className="save-status">
            <Save size={14} />
            {saveMessage}
          </div>
        </div>

        <div
          style={{
            background: "#111827",
            padding: "24px",
            borderRadius: "14px",
            marginBottom: "24px",
            color: "white",
          }}
        >
          <h2>✨ AI Workload Assistant</h2>

          <p>
            Describe your application and let AI extract your workload details.
          </p>

          <textarea
            value={aiDescription}
            onChange={(event) => setAiDescription(event.target.value)}
            placeholder="Example: My chatbot handles 50,000 requests monthly, with 1,000 input tokens and 500 output tokens per request. It uses OpenAI for customer support."
            maxLength={4000}
            rows={4}
            style={{
              width: "100%",
              padding: "12px",
              borderRadius: "8px",
              marginBottom: "12px",
              boxSizing: "border-box",
            }}
          />

          <button
            type="button"
            onClick={handleAIIntake}
            disabled={aiLoading}
            style={{ padding: "12px 20px", cursor: "pointer" }}
          >
            {aiLoading ? "Generating..." : "Generate Workloads with AI"}
          </button>

          {aiError && <p style={{ color: "#fca5a5" }}>{aiError}</p>}

          {inferredFields.length > 0 && (
            <p style={{ color: "#fde68a" }}>
              AI estimated these fields: {inferredFields.join(", ")}. Please
              review and edit the workload details below.
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit}>
          {workloads.map((workload, index) => (
            <section className="workload-card" key={workload.id}>
              <div className="workload-card-heading">
                <div className="workload-card-title">
                  <span className="workload-number">{index + 1}</span>

                  <div>
                    <h2>Workload {index + 1}</h2>
                    <p>Configure your model usage</p>
                  </div>
                </div>

                {workloads.length > 1 && (
                  <button
                    type="button"
                    className="remove-workload"
                    onClick={() => removeWorkload(workload.id)}
                    aria-label={`Remove workload ${index + 1}`}
                  >
                    <Trash2 size={16} />
                    Remove
                  </button>
                )}
              </div>

              <div className="workload-fields">
                <div className="form-field">
                  <label htmlFor={`provider-${workload.id}`}>Provider</label>

                  <select
                    id={`provider-${workload.id}`}
                    value={workload.provider}
                    onChange={(event) => {
                      const selectedProvider = event.target.value;

                      saveWorkloads(
                        workloads.map((item) =>
                          item.id === workload.id
                            ? {
                                ...item,
                                provider: selectedProvider,
                                model: "",
                              }
                            : item,
                        ),
                      );
                    }}
                    required
                  >
                    <option value="">Select a provider</option>

                    {providers.map((provider) => (
                      <option key={provider} value={provider}>
                        {provider}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor={`model-${workload.id}`}>Model name</label>

                  <select
                    id={`model-${workload.id}`}
                    value={workload.model}
                    onChange={(event) =>
                      updateWorkload(workload.id, "model", event.target.value)
                    }
                    required
                    disabled={!workload.provider}
                  >
                    <option value="">
                      {workload.provider
                        ? "Select a model"
                        : "Select a provider first"}
                    </option>

                    {modelPricing
                      .filter((model) => model.provider === workload.provider)
                      .map((model) => (
                        <option key={model.id} value={model.name}>
                          {model.name} — {model.tier}
                          {model.pricingStatus === "unavailable"
                            ? " (Pricing unavailable)"
                            : model.pricingStatus === "partial"
                              ? " (Partial pricing)"
                              : ""}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor={`requests-${workload.id}`}>
                    Requests per month
                  </label>

                  <input
                    id={`requests-${workload.id}`}
                    type="number"
                    min="1"
                    step="1"
                    value={workload.requestsPerMonth}
                    onChange={(event) =>
                      updateWorkload(
                        workload.id,
                        "requestsPerMonth",
                        Number(event.target.value),
                      )
                    }
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor={`input-${workload.id}`}>
                    Average input tokens / request
                  </label>

                  <input
                    id={`input-${workload.id}`}
                    type="number"
                    min="0"
                    step="1"
                    value={workload.inputTokens}
                    onChange={(event) =>
                      updateWorkload(
                        workload.id,
                        "inputTokens",
                        Number(event.target.value),
                      )
                    }
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor={`output-${workload.id}`}>
                    Average output tokens / request
                  </label>

                  <input
                    id={`output-${workload.id}`}
                    type="number"
                    min="0"
                    step="1"
                    value={workload.outputTokens}
                    onChange={(event) =>
                      updateWorkload(
                        workload.id,
                        "outputTokens",
                        Number(event.target.value),
                      )
                    }
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor={`task-${workload.id}`}>Task type</label>

                  <select
                    id={`task-${workload.id}`}
                    value={workload.taskType}
                    onChange={(event) =>
                      updateWorkload(
                        workload.id,
                        "taskType",
                        event.target.value,
                      )
                    }
                  >
                    <option value="chat">Chat</option>
                    <option value="classification">
                      Classification / Extraction
                    </option>
                    <option value="summarisation">Summarisation</option>
                    <option value="code">Code generation</option>
                    <option value="rag">RAG / Q&amp;A</option>
                    <option value="agentic">Agentic / Multi-step</option>
                  </select>
                </div>

                <div className="form-field full-width">
                  <label htmlFor={`quality-${workload.id}`}>
                    Quality requirement
                  </label>

                  <select
                    id={`quality-${workload.id}`}
                    value={workload.qualityRequirement}
                    onChange={(event) =>
                      updateWorkload(
                        workload.id,
                        "qualityRequirement",
                        event.target.value,
                      )
                    }
                  >
                    <option value="frontier">Must stay frontier</option>
                    <option value="good-enough">Good enough is fine</option>
                    <option value="cheapest">Cheapest that works</option>
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor={`prefix-${workload.id}`}>
                    Repeated prompt prefix share (%)
                  </label>

                  <input
                    id={`prefix-${workload.id}`}
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={workload.repeatedPrefixShare}
                    onChange={(event) =>
                      updateWorkload(
                        workload.id,
                        "repeatedPrefixShare",
                        Math.min(100, Math.max(0, Number(event.target.value))),
                      )
                    }
                  />

                  <small>
                    Estimated percentage of input tokens that can be served as
                    cache reads.
                  </small>
                </div>

                <div className="form-field">
                  <label htmlFor={`cache-write-${workload.id}`}>
                    Cache-write share (%)
                  </label>

                  <input
                    id={`cache-write-${workload.id}`}
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={workload.cacheWriteSharePercent ?? 0}
                    onChange={(event) =>
                      updateWorkload(
                        workload.id,
                        "cacheWriteSharePercent",
                        Math.min(100, Math.max(0, Number(event.target.value))),
                      )
                    }
                  />

                  <small>
                    Percentage of input tokens written to cache. Leave at 0 if
                    unknown.
                  </small>
                </div>

                <div className="form-field">
                  <label htmlFor={`batch-${workload.id}`}>
                    Requests that can wait up to 24 hours
                  </label>

                  <input
                    id={`batch-${workload.id}`}
                    type="number"
                    min="0"
                    max={workload.requestsPerMonth}
                    step="1"
                    value={workload.batchRequests}
                    onChange={(event) =>
                      updateWorkload(
                        workload.id,
                        "batchRequests",
                        Math.min(
                          workload.requestsPerMonth,
                          Math.max(0, Number(event.target.value)),
                        ),
                      )
                    }
                  />

                  <small>Monthly requests eligible for batch processing.</small>
                </div>

                <div className="form-field">
                  <label htmlFor={`routing-model-${workload.id}`}>
                    Routing target model
                  </label>

                  <select
                    id={`routing-model-${workload.id}`}
                    value={workload.routingTargetModel ?? ""}
                    onChange={(event) => {
                      const selectedModel = event.target.value;

                      saveWorkloads(
                        workloads.map((item) =>
                          item.id === workload.id
                            ? {
                                ...item,
                                routingTargetModel: selectedModel,
                                easyRequestSharePercent: selectedModel
                                  ? (item.easyRequestSharePercent ?? 0)
                                  : 0,
                              }
                            : item,
                        ),
                      );
                    }}
                  >
                    <option value="">No model routing</option>

                    {routableModels.map((model) => (
                      <option key={model.id} value={model.id}>
                        {model.provider} — {model.name}
                      </option>
                    ))}
                  </select>

                  <small>
                    Choose a model for eligible easy requests. Only models with
                    standard pricing are listed.
                  </small>
                </div>

                <div className="form-field">
                  <label htmlFor={`routing-share-${workload.id}`}>
                    Easy requests routed to target (%)
                  </label>

                  <input
                    id={`routing-share-${workload.id}`}
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={workload.easyRequestSharePercent ?? 0}
                    disabled={!workload.routingTargetModel}
                    onChange={(event) =>
                      updateWorkload(
                        workload.id,
                        "easyRequestSharePercent",
                        Math.min(100, Math.max(0, Number(event.target.value))),
                      )
                    }
                  />

                  <small>
                    Percentage of non-batch requests sent to the selected target
                    model.
                  </small>
                </div>

                <div className="form-field">
                  <label htmlFor={`committed-capacity-${workload.id}`}>
                    Committed capacity usage (%)
                  </label>

                  <input
                    id={`committed-capacity-${workload.id}`}
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={workload.committedCapacitySharePercent ?? 0}
                    onChange={(event) =>
                      updateWorkload(
                        workload.id,
                        "committedCapacitySharePercent",
                        Math.min(100, Math.max(0, Number(event.target.value))),
                      )
                    }
                  />

                  <small>
                    Percentage of regular, non-batch usage covered by committed
                    capacity. Assumes a 20% discount.
                  </small>
                </div>
              </div>
            </section>
          ))}

          <button
            type="button"
            className="add-workload-button"
            onClick={addWorkload}
          >
            <Plus size={17} />
            Add another workload
          </button>

          <div className="workload-submit-area">
            <div>
              <strong>
                {workloads.length} workload
                {workloads.length === 1 ? "" : "s"} added
              </strong>

              <p>You can add multiple models and usage patterns.</p>
            </div>

            <button type="submit" className="analyze-button">
              Continue
              <ArrowRight size={18} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default WorkloadForm;
