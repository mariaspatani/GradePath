/**
 * src/lib/ai/provider.ts
 *
 * Server-side AI provider abstraction for GradePath.
 * Supports Google Gemini (primary) and Groq (fallback), with configurable
 * primary provider via `AI_PRIMARY_PROVIDER`.
 *
 * NEVER import this file in client components — it reads server-only env vars
 * (`GEMINI_API_KEY`, `GROQ_API_KEY`, `AI_PRIMARY_PROVIDER`).
 */

import { GoogleGenAI } from "@google/genai";
import Groq from "groq-sdk";

export type AiProviderName = "gemini" | "groq";

export interface AiJsonRequest {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
}

export interface AiJsonResponse<T> {
  data: T;
  provider: AiProviderName;
  model: string;
}

export class AiServiceError extends Error {
  code: "AI_NOT_CONFIGURED" | "AI_PROVIDER_FAILED" | "AI_INVALID_JSON";
  constructor(
    code: "AI_NOT_CONFIGURED" | "AI_PROVIDER_FAILED" | "AI_INVALID_JSON",
    message: string
  ) {
    super(message);
    this.name = "AiServiceError";
    this.code = code;
  }
}

const GEMINI_MODEL = "gemini-2.5-flash";
const GROQ_MODEL = "llama-3.3-70b-versatile";

function parseKeyList(single?: string, multi?: string): string[] {
  const keys: string[] = [];
  if (single && single.trim()) keys.push(single.trim());
  if (multi && multi.trim()) {
    for (const k of multi.split(",")) {
      const trimmed = k.trim();
      if (trimmed && !keys.includes(trimmed)) keys.push(trimmed);
    }
  }
  return keys;
}

export function getAiConfigurationStatus(): {
  geminiConfigured: boolean;
  groqConfigured: boolean;
  primaryProvider: AiProviderName;
} {
  const geminiKeys = parseKeyList(
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEYS
  );
  const groqKeys = parseKeyList(
    process.env.GROQ_API_KEY,
    process.env.GROQ_API_KEYS
  );
  const rawPrimary = (process.env.AI_PRIMARY_PROVIDER ?? "gemini").toLowerCase();
  const primaryProvider: AiProviderName = rawPrimary === "groq" ? "groq" : "gemini";
  return {
    geminiConfigured: geminiKeys.length > 0,
    groqConfigured: groqKeys.length > 0,
    primaryProvider,
  };
}

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

function parseJsonStrict<T>(raw: string): T {
  const cleaned = stripMarkdownFences(raw);
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Try extracting the first JSON object if extra prose surrounded it
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new AiServiceError(
      "AI_INVALID_JSON",
      "The AI service returned a non-JSON response."
    );
  }
}

async function callGeminiJson<T>(req: AiJsonRequest): Promise<AiJsonResponse<T>> {
  const keys = parseKeyList(
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEYS
  );
  if (keys.length === 0) {
    throw new AiServiceError(
      "AI_NOT_CONFIGURED",
      "GEMINI_API_KEY is not configured."
    );
  }

  let lastErr: unknown = null;
  for (const apiKey of keys) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: req.userPrompt,
        config: {
          systemInstruction: req.systemPrompt,
          responseMimeType: "application/json",
          temperature: req.temperature ?? 0.2,
        },
      });
      const text = response.text;
      if (!text) {
        throw new Error("Gemini returned an empty response.");
      }
      const data = parseJsonStrict<T>(text);
      return { data, provider: "gemini", model: GEMINI_MODEL };
    } catch (err) {
      lastErr = err;
    }
  }

  throw new AiServiceError(
    "AI_PROVIDER_FAILED",
    lastErr instanceof Error ? lastErr.message : "Gemini request failed."
  );
}

async function callGroqJson<T>(req: AiJsonRequest): Promise<AiJsonResponse<T>> {
  const keys = parseKeyList(
    process.env.GROQ_API_KEY,
    process.env.GROQ_API_KEYS
  );
  if (keys.length === 0) {
    throw new AiServiceError(
      "AI_NOT_CONFIGURED",
      "GROQ_API_KEY is not configured."
    );
  }

  let lastErr: unknown = null;
  for (const apiKey of keys) {
    try {
      const groq = new Groq({ apiKey });
      const completion = await groq.chat.completions.create({
        model: GROQ_MODEL,
        temperature: req.temperature ?? 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: req.systemPrompt },
          { role: "user", content: req.userPrompt },
        ],
      });
      const text = completion.choices[0]?.message?.content;
      if (!text) {
        throw new Error("Groq returned an empty response.");
      }
      const data = parseJsonStrict<T>(text);
      return { data, provider: "groq", model: GROQ_MODEL };
    } catch (err) {
      lastErr = err;
    }
  }

  throw new AiServiceError(
    "AI_PROVIDER_FAILED",
    lastErr instanceof Error ? lastErr.message : "Groq request failed."
  );
}

/**
 * Generates structured JSON using the configured primary provider (Gemini by
 * default) and automatically falls back to the secondary provider (Groq) if the
 * primary fails.
 */
export async function generateStructuredJson<T>(
  req: AiJsonRequest
): Promise<AiJsonResponse<T>> {
  const status = getAiConfigurationStatus();
  if (!status.geminiConfigured && !status.groqConfigured) {
    throw new AiServiceError(
      "AI_NOT_CONFIGURED",
      "AI analysis is not configured. Add GEMINI_API_KEY or GROQ_API_KEY to your server environment."
    );
  }

  const order: AiProviderName[] =
    status.primaryProvider === "groq" ? ["groq", "gemini"] : ["gemini", "groq"];

  const errors: string[] = [];
  for (const provider of order) {
    if (provider === "gemini" && !status.geminiConfigured) continue;
    if (provider === "groq" && !status.groqConfigured) continue;
    try {
      return provider === "gemini"
        ? await callGeminiJson<T>(req)
        : await callGroqJson<T>(req);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${provider}: ${msg}`);
    }
  }

  throw new AiServiceError(
    "AI_PROVIDER_FAILED",
    `All configured AI providers failed (${errors.join(" | ")}). Please retry.`
  );
}
