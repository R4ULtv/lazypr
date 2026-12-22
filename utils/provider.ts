import * as z from "zod/v4";
import { SUPPORTED_PROVIDERS, type ConfigKey, type ProviderType, config } from "./config";
import type { GitCommit } from "./git";
import { getAvailableLabels } from "./labels";
import {
  buildPrompt,
  getSystemPrompt,
  MAX_TITLE_LENGTH,
  MIN_DESCRIPTION_LENGTH,
  MIN_TITLE_LENGTH,
  type PromptInput,
} from "./prompts";

export const MODEL_NAME = "Qwen 3.8 27B";

export const GENERATION_PARAMETERS = {
  reasoning_effort: "low",
  temperature: 0.7,
  top_p: 0.8,
  presence_penalty: 1,
} as const;

export type { ProviderType } from "./config";

interface ProviderConfig {
  name: ProviderType;
  label: string;
  hint: string;
  apiKeyConfigKey: ConfigKey;
  apiKeyUrl: string;
  endpoint: string;
  modelId: string;
  reasoningFormat?: "hidden";
}

interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}

interface GenerationResult {
  object: {
    title: string;
    description: string;
    labels: string[];
  };
  usage: TokenUsage;
  finishReason: string;
}

const providers: Record<ProviderType, ProviderConfig> = {
  groq: {
    name: "groq",
    label: "Groq",
    hint: "~450+ tokens/s",
    apiKeyConfigKey: "GROQ_API_KEY",
    apiKeyUrl: "https://console.groq.com/keys",
    endpoint: "https://api.groq.com/openai/v1/chat/completions",
    modelId: "qwen/qwen3.8-27b",
    reasoningFormat: "hidden",
  },
  cerebras: {
    name: "cerebras",
    label: "Cerebras",
    hint: "~1,500 tokens/s",
    apiKeyConfigKey: "CEREBRAS_API_KEY",
    apiKeyUrl: "https://cloud.cerebras.ai/",
    endpoint: "https://api.cerebras.ai/v1/chat/completions",
    modelId: "qwen-3.8-27b",
  },
};

export const PROVIDER_OPTIONS = SUPPORTED_PROVIDERS.map((value) => ({
  value,
  label: providers[value].label,
  hint: providers[value].hint,
}));

const chatCompletionSchema = z.object({
  choices: z
    .array(
      z.object({
        finish_reason: z.string().nullable().optional(),
        message: z.object({ content: z.string().nullable() }),
      }),
    )
    .min(1),
  usage: z
    .object({
      prompt_tokens: z.number().optional(),
      completion_tokens: z.number().optional(),
      total_tokens: z.number().optional(),
    })
    .optional(),
});

const apiErrorSchema = z.object({
  error: z
    .union([z.string(), z.object({ message: z.string().optional(), code: z.string().nullish() })])
    .optional(),
  message: z.string().optional(),
});

class ProviderRequestError extends Error {
  constructor(
    message: string,
    readonly recovery: "stop" | "retry" | "json_object",
    readonly retryAfterMs = 0,
  ) {
    super(message);
  }
}

export function isProviderType(value: string): value is ProviderType {
  return SUPPORTED_PROVIDERS.some((provider) => provider === value);
}

function getProviderConfig(providerName: string): ProviderConfig {
  if (!isProviderType(providerName)) {
    throw new Error(`Unknown provider: ${providerName}`);
  }

  return providers[providerName];
}

async function getCurrentProviderConfig(): Promise<ProviderConfig> {
  return getProviderConfig(await config.get("PROVIDER"));
}

export function getApiKeyConfigKey(provider: ProviderType): ConfigKey {
  return providers[provider].apiKeyConfigKey;
}

export function getApiKeyLink(provider: ProviderType): string {
  return providers[provider].apiKeyUrl;
}

export async function validateProviderApiKey(): Promise<void> {
  const provider = await getCurrentProviderConfig();
  const apiKey = await config.get(provider.apiKeyConfigKey);

  if (!apiKey) {
    throw new Error(
      `${provider.apiKeyConfigKey} is required for provider '${provider.name}'.\n` +
        `Get your API key: ${provider.apiKeyUrl}\n` +
        `Then set it with: lazypr config set ${provider.apiKeyConfigKey}=<your-api-key>`,
    );
  }
}

async function readApiError(response: Response) {
  const fallback = response.statusText || "Unknown API error";

  try {
    const body = apiErrorSchema.parse(await response.json());

    if (typeof body.error === "string") return { message: body.error };
    return { message: body.error?.message || body.message || fallback, code: body.error?.code };
  } catch {
    // The provider did not return JSON. Use the HTTP status text instead.
  }

  return { message: fallback };
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 409 || status === 429 || status >= 500;
}

function retryDelayMs(response: Response): number {
  const value = response.headers.get("retry-after");
  if (response.status !== 429 || !value) return 0;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(value);
  return Number.isNaN(date) ? 0 : Math.max(0, date - Date.now());
}

function buildResponseFormat(availableLabels: string[]) {
  return {
    type: "json_schema",
    json_schema: {
      name: "pull_request",
      strict: true,
      schema: {
        type: "object",
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          labels: {
            type: "array",
            items: { type: "string", enum: availableLabels },
          },
        },
        required: ["title", "description", "labels"],
        additionalProperties: false,
      },
    },
  } as const;
}

function buildLabelsSchema(availableLabels: string[]) {
  return z
    .array(z.string())
    .refine((labels) => labels.every((label) => availableLabels.includes(label)), {
      message: `Labels must be one of: ${availableLabels.join(", ")}`,
    });
}

function validationFeedback(error: z.ZodError): string {
  // Only send our own constraints back, never the rejected model output.
  const fields = new Set(error.issues.map((issue) => issue.path[0]));
  return [
    fields.has("title") && `Use a title of ${MIN_TITLE_LENGTH}-${MAX_TITLE_LENGTH} characters.`,
    fields.has("description") &&
      `Write at least ${MIN_DESCRIPTION_LENGTH} characters in the description.`,
    fields.has("labels") && "Choose at least one label from availableLabels.",
    fields.has(undefined) && "Return only the three required fields in one JSON object.",
  ]
    .filter(Boolean)
    .join(" ");
}

async function requestPullRequest(
  provider: ProviderConfig,
  apiKey: string,
  prompt: string,
  availableLabels: string[],
  timeout: number,
  useJsonObject: boolean,
): Promise<unknown> {
  let response: Response;

  try {
    response = await fetch(provider.endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: provider.modelId,
        ...GENERATION_PARAMETERS,
        ...(provider.reasoningFormat ? { reasoning_format: provider.reasoningFormat } : {}),
        messages: [
          { role: "system", content: getSystemPrompt() },
          { role: "user", content: prompt },
        ],
        response_format: useJsonObject
          ? { type: "json_object" }
          : buildResponseFormat(availableLabels),
      }),
      signal: AbortSignal.timeout(timeout),
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Network request failed";
    throw new ProviderRequestError(`${provider.name} request failed: ${detail}`, "retry");
  }

  if (!response.ok) {
    const { message, code } = await readApiError(response);
    // Groq can reject the model's generated JSON as a 400 even on a valid request.
    if (
      provider.name === "groq" &&
      response.status === 400 &&
      (code === "json_validate_failed" ||
        /^(Failed to generate JSON|Generated JSON does not match the expected schema)\b/i.test(
          message,
        ))
    ) {
      throw new ProviderRequestError(
        "groq failed to generate JSON matching the pull request schema (400)",
        "json_object",
      );
    }
    const retryAfterMs = retryDelayMs(response);
    throw new ProviderRequestError(
      `${provider.name} request failed (${response.status}): ${message}`,
      isRetryableStatus(response.status) && retryAfterMs <= timeout ? "retry" : "stop",
      retryAfterMs,
    );
  }

  try {
    return await response.json();
  } catch {
    throw new ProviderRequestError(`${provider.name} returned an invalid JSON response`, "retry");
  }
}

function hasRepeatedParagraph(description: string): boolean {
  const paragraphs = description.split(/\r?\n\s*\r?\n/).map((text) => text.trim());
  return paragraphs.some(
    (text, index) => text.length >= MIN_DESCRIPTION_LENGTH && text === paragraphs[index - 1],
  );
}

async function generateWithRetries(
  provider: ProviderConfig,
  apiKey: string,
  input: PromptInput,
  timeout: number,
  maxRetries: number,
): Promise<GenerationResult> {
  const prompt = buildPrompt(input);
  const { availableLabels } = input;
  const pullRequestSchema = z
    .object({
      title: z.string().trim().min(MIN_TITLE_LENGTH).max(MAX_TITLE_LENGTH),
      description: z.string().trim().min(MIN_DESCRIPTION_LENGTH),
      labels: buildLabelsSchema(availableLabels).min(1),
    })
    .strict();

  let useJsonObject = false;
  const outputRecovery = provider.name === "groq" ? "json_object" : "retry";
  let retryHint = "";

  for (let attempt = 0; ; attempt += 1) {
    try {
      const payload = chatCompletionSchema.safeParse(
        await requestPullRequest(
          provider,
          apiKey,
          prompt + retryHint,
          availableLabels,
          timeout,
          useJsonObject,
        ),
      );
      if (!payload.success) {
        throw new ProviderRequestError(
          `${provider.name} returned an invalid chat completion`,
          "retry",
        );
      }
      const choice = payload.data.choices[0];
      if (choice?.finish_reason === "length") {
        retryHint =
          "\n\nThe previous response was cut off. Keep the description concise and complete the JSON object.";
        throw new ProviderRequestError(
          `${provider.name} reached the output token limit before completing the pull request`,
          outputRecovery,
        );
      }
      const content = choice?.message.content;

      if (!content) {
        throw new ProviderRequestError(`${provider.name} returned an empty response`, "retry");
      }

      let generated: unknown;
      try {
        generated = JSON.parse(content);
      } catch {
        throw new ProviderRequestError(
          `${provider.name} returned invalid structured output`,
          outputRecovery,
        );
      }

      const result = pullRequestSchema.safeParse(generated);
      if (
        !result.success ||
        (!input.pullRequestTemplate?.trim() && hasRepeatedParagraph(result.data.description))
      ) {
        const corrections = result.success
          ? "Remove repeated paragraphs from the description."
          : validationFeedback(result.error);
        retryHint = `\n\nThe previous output failed validation. ${corrections}`;
        throw new ProviderRequestError(
          `${provider.name} returned output that failed validation: ${corrections}`,
          result.success ? outputRecovery : "retry",
        );
      }
      const inputTokens = payload.data.usage?.prompt_tokens ?? 0;
      const outputTokens = payload.data.usage?.completion_tokens ?? 0;

      return {
        object: result.data,
        usage: {
          inputTokens,
          outputTokens,
          totalTokens: payload.data.usage?.total_tokens ?? inputTokens + outputTokens,
        },
        finishReason: choice.finish_reason ?? "unknown",
      };
    } catch (error) {
      if (
        !(error instanceof ProviderRequestError) ||
        error.recovery === "stop" ||
        attempt >= maxRetries
      ) {
        throw error;
      }
      if (error.recovery === "json_object") useJsonObject = true;
      if (error.retryAfterMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, error.retryAfterMs));
      }
    }
  }
}

export async function generatePullRequest(
  sourceBranch: string,
  targetBranch: string,
  commits: GitCommit[],
  template?: string,
  localeOverride?: string,
  contextOverride?: string,
): Promise<GenerationResult> {
  const provider = await getCurrentProviderConfig();
  const apiKey = await config.get(provider.apiKeyConfigKey);

  if (!apiKey) {
    throw new Error(
      `${provider.apiKeyConfigKey} is required. Set it with: lazypr config set ${provider.apiKeyConfigKey}=<your-api-key>`,
    );
  }

  const [locale, context, customLabelsConfig, timeout, maxRetries] = await Promise.all([
    localeOverride ? Promise.resolve(localeOverride) : config.get("LOCALE"),
    contextOverride ? Promise.resolve(contextOverride) : config.get("CONTEXT"),
    config.get("CUSTOM_LABELS"),
    config.get("TIMEOUT"),
    config.get("MAX_RETRIES"),
  ]);
  const input = {
    locale,
    sourceBranch,
    targetBranch,
    additionalGuidance: context,
    availableLabels: getAvailableLabels(customLabelsConfig),
    commitMessages: commits.map((commit) => commit.message),
    pullRequestTemplate: template,
  };

  return generateWithRetries(
    provider,
    apiKey,
    input,
    Number.parseInt(timeout, 10),
    Number.parseInt(maxRetries, 10),
  );
}
