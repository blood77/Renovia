import "server-only";
import { ANALYSIS_SCHEMA, ANALYSIS_SYSTEM, analysisUserPrompt } from "./prompts";
import { AIError, type AIProvider, type AnalysisOutput, type ImageEditOutput } from "./types";

const API = "https://generativelanguage.googleapis.com/v1beta/models";

type Part = { text?: string; inlineData?: { mimeType: string; data: string }; inline_data?: { mime_type: string; data: string } };

async function call(model: string, body: unknown, timeoutMs: number) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AIError("GEMINI_API_KEY manquante", "L'IA n'est pas encore configurée sur ce serveur.");
  const res = await fetch(`${API}/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  }).catch((e) => {
    throw new AIError(`réseau: ${e}`, "Le service d'IA ne répond pas. Réessayez dans un instant.");
  });
  if (!res.ok) {
    const txt = await res.text();
    if (res.status === 429) throw new AIError(`429 ${txt}`, "Le service d'IA est saturé ou le budget mensuel est atteint. Réessayez plus tard.");
    throw new AIError(`${res.status} ${txt}`, "Le service d'IA a renvoyé une erreur. Réessayez.");
  }
  return res.json() as Promise<{ candidates?: { content?: { parts?: Part[] }; finishReason?: string }[] }>;
}

export const gemini: AIProvider = {
  name: "gemini",

  async analyze(input): Promise<AnalysisOutput> {
    const model = process.env.GEMINI_TEXT_MODEL || "gemini-2.5-flash";
    const json = await call(
      model,
      {
        systemInstruction: { parts: [{ text: ANALYSIS_SYSTEM }] },
        contents: [
          {
            role: "user",
            parts: [
              ...input.images.map((im) => ({ inlineData: { mimeType: im.mimeType, data: im.base64 } })),
              { text: analysisUserPrompt(input) },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: ANALYSIS_SCHEMA,
          temperature: 0.8,
        },
      },
      90_000,
    );
    const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    try {
      const parsed = JSON.parse(text);
      if (!parsed.analysis || !Array.isArray(parsed.ideas) || parsed.ideas.length === 0) throw new Error("incomplet");
      return { analysis: parsed.analysis, ideas: parsed.ideas.slice(0, 3), model };
    } catch {
      throw new AIError(`JSON invalide: ${text.slice(0, 300)}`, "L'analyse n'a pas abouti. Réessayez.");
    }
  },

  async editImage(input): Promise<ImageEditOutput> {
    const model = process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image";
    const json = await call(
      model,
      {
        contents: [
          {
            role: "user",
            parts: [{ inlineData: { mimeType: input.image.mimeType, data: input.image.base64 } }, { text: input.instruction }],
          },
        ],
        generationConfig: { responseModalities: ["IMAGE"] },
      },
      120_000,
    );
    const parts = json.candidates?.[0]?.content?.parts ?? [];
    for (const p of parts) {
      const d = p.inlineData ?? (p.inline_data ? { mimeType: p.inline_data.mime_type, data: p.inline_data.data } : undefined);
      if (d?.data) return { mimeType: d.mimeType || "image/png", base64: d.data, model };
    }
    throw new AIError(`pas d'image: ${JSON.stringify(json).slice(0, 300)}`, "L'image n'a pas pu être générée. Essayez de reformuler la consigne.");
  },
};
