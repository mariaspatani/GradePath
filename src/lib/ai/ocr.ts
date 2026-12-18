/**
 * src/lib/ai/ocr.ts
 *
 * Server-side OCR / document text extraction using Gemini multimodal
 * capabilities (`gemini-2.5-flash`). Used for:
 *   1. Scanned / image-only PDF resumes
 *   2. Image-based or scanned PDF academic marksheets
 *
 * Never import in client components.
 */

import { GoogleGenAI } from "@google/genai";
import { AiServiceError, getAiConfigurationStatus } from "./provider";

function getGeminiKeys(): string[] {
  const keys: string[] = [];
  if (process.env.GEMINI_API_KEY?.trim()) {
    keys.push(process.env.GEMINI_API_KEY.trim());
  }
  if (process.env.GEMINI_API_KEYS?.trim()) {
    for (const k of process.env.GEMINI_API_KEYS.split(",")) {
      const t = k.trim();
      if (t && !keys.includes(t)) keys.push(t);
    }
  }
  return keys;
}

export async function ocrDocumentWithGemini(input: {
  base64Data: string;
  mimeType: string;
  prompt: string;
}): Promise<string> {
  const status = getAiConfigurationStatus();
  if (!status.geminiConfigured) {
    throw new AiServiceError(
      "AI_NOT_CONFIGURED",
      "OCR requires GEMINI_API_KEY to be configured on the server."
    );
  }

  const keys = getGeminiKeys();
  let lastErr: unknown = null;

  for (const apiKey of keys) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            inlineData: {
              mimeType: input.mimeType,
              data: input.base64Data,
            },
          },
          { text: input.prompt },
        ],
        config: { temperature: 0.1 },
      });
      const text = response.text?.trim();
      if (!text) throw new Error("Gemini OCR returned empty text.");
      return text;
    } catch (err) {
      lastErr = err;
    }
  }

  throw new AiServiceError(
    "AI_PROVIDER_FAILED",
    lastErr instanceof Error ? lastErr.message : "OCR failed."
  );
}
