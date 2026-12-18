
export type Provider =
  | "OpenAI"
  | "Anthropic"
  | "Google Gemini"
  | "Mistral"
  | "DeepSeek"
  | "Groq (Hosted Open-Weight Models)";

export type ModelTier = "Flagship" | "Mid-tier" | "Smallest";

export type PricingStatus = "provided" | "partial" | "unavailable";

export interface ModelPricing {
  id: string;
  modelId?: string;
  provider: Provider;
  name: string;
  tier: ModelTier;

  // USD per 1 million tokens
  inputPricePerMillion: number | null;
  outputPricePerMillion: number | null;
  cachedInputPricePerMillion: number | null;

  // Optional pricing fields
  cacheWritePricePerMillion?: number | null;
  batchInputPricePerMillion: number | null;
  batchOutputPricePerMillion: number | null;
  batchCachedInputPricePerMillion?: number | null;

  // Optional peak rates, used by DeepSeek
  peakInputPricePerMillion?: number | null;
  peakOutputPricePerMillion?: number | null;
  peakCachedInputPricePerMillion?: number | null;

  pricingStatus?: PricingStatus;
  pricingSource: string;
  lastVerified: string;
}

export const modelPricing: ModelPricing[] = [
  // OPENAI
  {
    id: "openai-astra",
    modelId: "gpt-6.3-astra",
    provider: "OpenAI",
    name: "GPT-6.3 Astra",
    tier: "Flagship",
    inputPricePerMillion: 8,
    outputPricePerMillion: 40,
    cachedInputPricePerMillion: null,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    batchCachedInputPricePerMillion: null,
    peakInputPricePerMillion: null,
    peakOutputPricePerMillion: null,
    peakCachedInputPricePerMillion: null,
    pricingStatus: "provided",
    pricingSource: "https://platform.openai.com/docs/models",
    lastVerified: "2026-12-19",
  },
  {
    id: "openai-sol",
    modelId: "gpt-6.2-sol",
    provider: "OpenAI",
    name: "GPT-6.2 Sol",
    tier: "Mid-tier",
    inputPricePerMillion: 2,
    outputPricePerMillion: 10,
    cachedInputPricePerMillion: null,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    batchCachedInputPricePerMillion: null,
    peakInputPricePerMillion: null,
    peakOutputPricePerMillion: null,
    peakCachedInputPricePerMillion: null,
    pricingStatus: "provided",
    pricingSource: "https://platform.openai.com/docs/models",
    lastVerified: "2026-12-19",
  },
  {
    id: "openai-luna",
    modelId: "gpt-6-luna",
    provider: "OpenAI",
    name: "GPT-6 Luna",
    tier: "Smallest",
    inputPricePerMillion: 0.1,
    outputPricePerMillion: 0.5,
    cachedInputPricePerMillion: null,
    cacheWritePricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    batchCachedInputPricePerMillion: null,
    peakInputPricePerMillion: null,
    peakOutputPricePerMillion: null,
    peakCachedInputPricePerMillion: null,
    pricingStatus: "provided",
    pricingSource: "https://platform.openai.com/docs/models",
    lastVerified: "2026-12-19",
  },

  // ANTHROPIC
  {
    id: "anthropic-fable",
    provider: "Anthropic",
    name: "Fable 5.2",
    tier: "Flagship",
    inputPricePerMillion: 8,
    outputPricePerMillion: 40,
    cachedInputPricePerMillion: 0.2,
    cacheWritePricePerMillion: 10,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    batchCachedInputPricePerMillion: null,
    peakInputPricePerMillion: null,
    peakOutputPricePerMillion: null,
    peakCachedInputPricePerMillion: null,
    pricingStatus: "provided",
    pricingSource: "Anthropic pricing table shared by user",
    lastVerified: "2026-12-19",
  },
  {
    id: "anthropic-sonnet",
    provider: "Anthropic",
    name: "Sonnet 5.5",
    tier: "Mid-tier",
    inputPricePerMillion: 2,
    outputPricePerMillion: 10,
    cachedInputPricePerMillion: 0.1,
    cacheWritePricePerMillion: 2.5,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    batchCachedInputPricePerMillion: null,
    peakInputPricePerMillion: null,
    peakOutputPricePerMillion: null,
    peakCachedInputPricePerMillion: null,
    pricingStatus: "provided",
    pricingSource: "Anthropic pricing table shared by user",
    lastVerified: "2026-12-19",
  },
  {
    id: "anthropic-haiku",
    provider: "Anthropic",
    name: "Haiku 5.5",
    tier: "Smallest",
    inputPricePerMillion: 0.1,
    outputPricePerMillion: 0.5,
    cachedInputPricePerMillion: 0.01,
    cacheWritePricePerMillion: 0.125,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    batchCachedInputPricePerMillion: null,
    peakInputPricePerMillion: null,
    peakOutputPricePerMillion: null,
    peakCachedInputPricePerMillion: null,
    pricingStatus: "provided",
    pricingSource: "Anthropic pricing table shared by user",
    lastVerified: "2026-12-19",
  },

  // GOOGLE GEMINI
  {
    id: "gemini-2.5-pro",
    modelId: "gemini-2.5-pro",
    provider: "Google Gemini",
    name: "Gemini 2.5 Pro",
    tier: "Flagship",
    inputPricePerMillion: null,
    outputPricePerMillion: null,
    cachedInputPricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingStatus: "unavailable",
    pricingSource: "https://ai.google.dev/gemini-api/docs/pricing",
    lastVerified: "2026-12-19",
  },
  {
    id: "gemini-2.5-flash",
    modelId: "gemini-2.5-flash",
    provider: "Google Gemini",
    name: "Gemini 2.5 Flash",
    tier: "Mid-tier",
    inputPricePerMillion: null,
    outputPricePerMillion: null,
    cachedInputPricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingStatus: "unavailable",
    pricingSource: "https://ai.google.dev/gemini-api/docs/pricing",
    lastVerified: "2026-12-19",
  },
  {
    id: "gemini-2.5-flash-lite",
    modelId: "gemini-2.5-flash-lite",
    provider: "Google Gemini",
    name: "Gemini 2.5 Flash-Lite",
    tier: "Smallest",
    inputPricePerMillion: 0.1,
    outputPricePerMillion: 0.4,
    cachedInputPricePerMillion: 0.01,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingStatus: "provided",
    pricingSource: "https://ai.google.dev/gemini-api/docs/pricing",
    lastVerified: "2026-12-19",
  },

  // MISTRAL
  {
    id: "mistral-large-4",
    provider: "Mistral",
    name: "Mistral Large 4",
    tier: "Flagship",
    inputPricePerMillion: 0.7,
    outputPricePerMillion: 2.1,
    cachedInputPricePerMillion: 0.07,
    batchInputPricePerMillion: 0.35,
    batchOutputPricePerMillion: 1.05,
    batchCachedInputPricePerMillion: 0.035,
    pricingStatus: "provided",
    pricingSource: "https://docs.mistral.ai/models/mistral-large-4-0",
    lastVerified: "2026-12-19",
  },
  {
    id: "mistral-small-4",
    provider: "Mistral",
    name: "Mistral Small 4",
    tier: "Mid-tier",
    inputPricePerMillion: 0.15,
    outputPricePerMillion: 0.6,
    cachedInputPricePerMillion: null,
    batchInputPricePerMillion: 0.075,
    batchOutputPricePerMillion: 0.3,
    pricingStatus: "provided",
    pricingSource: "https://docs.mistral.ai/models/mistral-small-4-0-26-03",
    lastVerified: "2026-12-19",
  },
  {
    id: "mistral-nano-5",
    provider: "Mistral",
    name: "Mistral 5 Nano",
    tier: "Smallest",
    inputPricePerMillion: 0.105,
    outputPricePerMillion: 0.3,
    cachedInputPricePerMillion: 0.0125,
    batchInputPricePerMillion: 0.0525,
    batchOutputPricePerMillion: 0.15,
    batchCachedInputPricePerMillion: 0.00625,
    pricingStatus: "provided",
    pricingSource: "https://docs.mistral.ai/models/mistral-5-nano",
    lastVerified: "2026-12-19",
  },

  // DEEPSEEK
  {
    id: "deepseek-v4-pro",
    provider: "DeepSeek",
    name: "DeepSeek V4 Pro",
    tier: "Flagship",
    inputPricePerMillion: 0.66,
    outputPricePerMillion: 1.98,
    cachedInputPricePerMillion: 0.022,
    peakInputPricePerMillion: 1.32,
    peakOutputPricePerMillion: 3.96,
    peakCachedInputPricePerMillion: 0.044,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingStatus: "provided",
    pricingSource: "https://api-docs.deepseek.com/quick_start/pricing",
    lastVerified: "2026-12-19",
  },
  {
    id: "deepseek-v4-flash",
    provider: "DeepSeek",
    name: "DeepSeek V4.1 Flash",
    tier: "Mid-tier",
    inputPricePerMillion: 0.15,
    outputPricePerMillion: 0.6,
    cachedInputPricePerMillion: 0.003,
    peakInputPricePerMillion: 0.3,
    peakOutputPricePerMillion: 1.2,
    peakCachedInputPricePerMillion: 0.006,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingStatus: "provided",
    pricingSource: "https://api-docs.deepseek.com/quick_start/pricing",
    lastVerified: "2026-12-19",
  },
  {
    id: "deepseek-smallest-unlisted",
    provider: "DeepSeek",
    name: "Smallest model — not listed",
    tier: "Smallest",
    inputPricePerMillion: null,
    outputPricePerMillion: null,
    cachedInputPricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingStatus: "unavailable",
    pricingSource: "No third model in the supplied pricing table",
    lastVerified: "2026-12-19",
  },

  // GROQ HOSTED OPEN-WEIGHT MODELS
  {
    id: "groq-gpt-oss-120b",
    modelId: "openai/gpt-oss-120b",
    provider: "Groq (Hosted Open-Weight Models)",
    name: "GPT-OSS 120B",
    tier: "Flagship",
    inputPricePerMillion: 0.33,
    outputPricePerMillion: 0.71,
    cachedInputPricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingStatus: "provided",
    pricingSource: "https://console.groq.com/docs/models",
    lastVerified: "2026-12-19",
  },
  {
    id: "groq-gpt-oss-20b",
    modelId: "openai/gpt-oss-20b",
    provider: "Groq (Hosted Open-Weight Models)",
    name: "GPT-OSS 20B",
    tier: "Mid-tier",
    inputPricePerMillion: 0.17,
    outputPricePerMillion: 0.36,
    cachedInputPricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingStatus: "provided",
    pricingSource: "https://console.groq.com/docs/models",
    lastVerified: "2026-12-19",
  },
  {
    id: "groq-llama-8b",
    modelId: "llama-3.1-8b-instant",
    provider: "Groq (Hosted Open-Weight Models)",
    name: "Llama 3.1 8B Instant",
    tier: "Smallest",
    inputPricePerMillion: null,
    outputPricePerMillion: null,
    cachedInputPricePerMillion: null,
    batchInputPricePerMillion: null,
    batchOutputPricePerMillion: null,
    pricingStatus: "unavailable",
    pricingSource: "https://console.groq.com/docs/models",
    lastVerified: "2026-12-19",
  },
];
