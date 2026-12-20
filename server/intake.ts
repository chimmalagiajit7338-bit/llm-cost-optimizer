
import Groq from "groq-sdk";
import { z } from "zod";

const workloadSchema = z.object({
  provider: z.string().min(1),
  model: z.string().min(1),
  requestsPerMonth: z.number().int().positive(),
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
  taskType: z.string().min(1),
  qualityRequirement: z.string().min(1),
  repeatedPrefixShare: z.number().min(0).max(100),
  batchRequests: z.number().int().nonnegative(),
  inferredFields: z.array(z.string()),
}).refine(
  (item) => item.batchRequests <= item.requestsPerMonth,
  { message: "Batch requests cannot exceed monthly requests." },
);

const intakeSchema = z.object({
  workloads: z.array(workloadSchema).min(1).max(10),
});

export type ExtractedWorkload = z.infer<typeof workloadSchema>;

export async function extractWorkloads(
  groq: Groq,
  description: string,
): Promise<ExtractedWorkload[]> {
  if (!description.trim() || description.length > 4000) {
    throw new Error("Description must contain 1–4000 characters.");
  }

  const completion = await groq.chat.completions.create(
    {
      model: "openai/gpt-oss-20b",
      temperature: 0.1,
      max_tokens: 1800,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `Convert the user's LLM workload description into JSON.

Return ONLY this structure:
{
  "workloads": [
    {
      "provider": "OpenAI",
      "model": "model name",
      "requestsPerMonth": 10000,
      "inputTokens": 1000,
      "outputTokens": 500,
      "taskType": "chat",
      "qualityRequirement": "good-enough",
      "repeatedPrefixShare": 0,
      "batchRequests": 0,
      "inferredFields": ["inputTokens"]
    }
  ]
}

Rules:
- Extract one workload per distinct use case.
- Supported provider names: OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq.
- Use a suitable model name for the provider if the user does not specify one.
- Numeric fields must be numbers, not strings.
- requestsPerMonth must be positive.
- inputTokens and outputTokens are average tokens per request.
- repeatedPrefixShare is a percentage from 0 to 100.
- batchRequests is the monthly number of batch-eligible requests and cannot exceed requestsPerMonth.
- taskType should be a short description such as chat, coding, summarization, or extraction.
- qualityRequirement should be one of: low-cost, good-enough, high-quality.
- When a value is missing, make a reasonable estimate and include its field name in inferredFields.
- Never invent multiple workloads unless the description indicates multiple use cases.
- Return valid JSON only.`,
        },
        { role: "user", content: description },
      ],
    },
    { timeout: 20000 },
  );

  const content = completion.choices[0]?.message?.content;

  if (!content) {
    throw new Error("The AI returned an empty response. Please try again.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("The AI returned invalid JSON. Please try again.");
  }

  const result = intakeSchema.safeParse(parsed);

  if (!result.success) {
    throw new Error("The AI response did not pass validation. Please try manual entry.");
  }

  return result.data.workloads;
}
