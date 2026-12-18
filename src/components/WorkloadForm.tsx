import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Plus, Trash2, ArrowRight, ArrowLeft, Save } from "lucide-react";
import "./WorkloadForm.css";

type Workload = {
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
};

const STORAGE_KEY = "llm-cost-optimizer-workloads";

const providers = [
  "OpenAI",
  "Anthropic",
  "Google Gemini",
  "Mistral",
  "DeepSeek",
  "Groq (Hosted Open-Weight Models)",
];
type ModelOption = {
  name: string;
  tier: "Flagship" | "Mid-tier" | "Smallest";
};

const modelsByProvider: Record<string, ModelOption[]> = {
  OpenAI: [
    { name: "GPT-4.1", tier: "Flagship" },
    { name: "GPT-4.1 mini", tier: "Mid-tier" },
    { name: "GPT-4.1 nano", tier: "Smallest" },
  ],
  Anthropic: [
    { name: "Claude Opus 4.5", tier: "Flagship" },
    { name: "Claude Sonnet 4.5", tier: "Mid-tier" },
    { name: "Claude Haiku 4.5", tier: "Smallest" },
  ],
  "Google Gemini": [
    { name: "Gemini 2.5 Pro", tier: "Flagship" },
    { name: "Gemini 2.5 Flash", tier: "Mid-tier" },
    { name: "Gemini 2.5 Flash-Lite", tier: "Smallest" },
  ],
  Mistral: [
    { name: "Mistral Large", tier: "Flagship" },
    { name: "Mistral Medium", tier: "Mid-tier" },
    { name: "Ministral 3B", tier: "Smallest" },
  ],
  DeepSeek: [
    { name: "DeepSeek V3", tier: "Flagship" },
    { name: "DeepSeek V3 Chat", tier: "Mid-tier" },
    { name: "DeepSeek R1 Distill Qwen 1.5B", tier: "Smallest" },
  ],
  "Groq (Hosted Open-Weight Models)": [
    { name: "Llama 3.3 70B", tier: "Flagship" },
    { name: "Llama 3.1 8B", tier: "Mid-tier" },
    { name: "Llama 3.2 1B", tier: "Smallest" },
  ],
};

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
        return parsed as Workload[];
      }
    }
  } catch {
    console.warn("Could not restore saved workloads.");
  }

  return [createWorkload(1)];
}

function WorkloadForm() {
  const [workloads, setWorkloads] = useState<Workload[]>(loadWorkloads);
  const [saveMessage, setSaveMessage] = useState(
    "Your changes are saved automatically.",
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workloads));
      setSaveMessage("Your changes are saved automatically.");
    } catch {
      setSaveMessage("Unable to save data in this browser.");
    }
  }, [workloads]);

  const updateWorkload = (
    id: number,
    field: keyof Workload,
    value: string | number,
  ) => {
    setWorkloads((current) =>
      current.map((workload) =>
        workload.id === id ? { ...workload, [field]: value } : workload,
      ),
    );
  };

  const addWorkload = () => {
    const nextId = Math.max(0, ...workloads.map((item) => item.id)) + 1;
    setWorkloads((current) => [...current, createWorkload(nextId)]);
  };

  const removeWorkload = (id: number) => {
    setWorkloads((current) => current.filter((workload) => workload.id !== id));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    console.log("Workload details:", workloads);

    alert(
      "Your workloads have been saved! Cost analysis will be connected in the next development phase.",
    );
  };

  return (
    <div className="workload-page">
      <div className="workload-container">
        <a href="/" className="back-link">
          <ArrowLeft size={16} /> Back to home
        </a>

        <div className="workload-heading">
          <span className="workload-eyebrow">LLM COST ANALYZER</span>
          <h1>Describe your AI workloads</h1>
          <p>
            Add the models and usage patterns behind your AI application. We'll
            use these details to estimate your monthly costs.
          </p>
          <div className="save-status">
            <Save size={14} />
            {saveMessage}
          </div>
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
                      updateWorkload(
                        workload.id,
                        "provider",
                        event.target.value,
                      );
                      updateWorkload(workload.id, "model", "");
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

                    {(modelsByProvider[workload.provider] || []).map(
                      (model) => (
                        <option key={model.name} value={model.name}>
                          {model.name} — {model.tier}
                        </option>
                      ),
                    )}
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
                    <option value="rag">RAG / Q&A</option>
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
                    How much of your input is repeated across requests?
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
              </div>
            </section>
          ))}

          <button
            type="button"
            className="add-workload-button"
            onClick={addWorkload}
          >
            <Plus size={17} /> Add another workload
          </button>

          <div className="workload-submit-area">
            <div>
              <strong>
                {workloads.length} workload{workloads.length === 1 ? "" : "s"}{" "}
                added
              </strong>
              <p>You can add multiple models and usage patterns.</p>
            </div>

            <button type="submit" className="analyze-button">
              Continue <ArrowRight size={18} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default WorkloadForm;
