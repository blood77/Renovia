import "server-only";
import { ANALYSIS_SCHEMA, analysisSystem, analysisUserPrompt } from "./prompts";
import { normalizeAnalysis, normalizeIdea } from "./normalize";
import { AIError, type AIProvider, type AnalysisOutput, type ImageEditOutput } from "./types";

const API = "https://generativelanguage.googleapis.com/v1beta/models";

type Part = { text?: string; inlineData?: { mimeType: string; data: string }; inline_data?: { mime_type: string; data: string } };

// Les noms de modèles Google changent souvent. Si le modèle configuré n'existe plus,
// on choisit automatiquement un modèle disponible de la même famille.
const resolved = new Map<string, string>();

async function pickModel(kind: "text" | "image"): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY!.trim().replace(/^["']|["']$/g, "");
  const res = await fetch(`${API}?pageSize=200`, { headers: { "x-goog-api-key": key } }).catch(() => null);
  if (!res?.ok) return null;
  const { models = [] } = (await res.json()) as { models?: { name: string; supportedGenerationMethods?: string[] }[] };
  const names = models
    .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
    .map((m) => m.name.replace("models/", ""))
    .filter((n) => !n.includes("preview") || kind === "image");
  const pick = kind === "image"
    ? names.find((n) => n.includes("pro") && n.includes("image")) ?? names.find((n) => n.includes("flash") && n.includes("image")) ?? names.find((n) => n.includes("image"))
    : names.find((n) => n.includes("flash") && !n.includes("lite") && !n.includes("image") && !n.includes("tts") && !n.includes("live"));
  return pick ?? null;
}

async function call(model: string, body: unknown, timeoutMs: number, kind: "text" | "image" = "text") {
  const first = await callOnce(resolved.get(model) ?? model, body, timeoutMs);
  if (first !== "not_found") return first;
  const alt = await pickModel(kind);
  if (!alt) throw new AIError(`modèle ${model} introuvable`, "Le modèle d'IA configuré n'est plus disponible.");
  console.warn(`[ai] modèle ${model} introuvable, utilisation de ${alt}`);
  resolved.set(model, alt);
  const second = await callOnce(alt, body, timeoutMs);
  if (second === "not_found") throw new AIError(`modèle ${alt} introuvable`, "Le modèle d'IA configuré n'est plus disponible.");
  return second;
}

async function callOnce(model: string, body: unknown, timeoutMs: number) {
  const key = process.env.GEMINI_API_KEY?.trim().replace(/^["']|["']$/g, "");
  if (!key) throw new AIError("GEMINI_API_KEY manquante", "L'IA n'est pas encore configurée sur ce serveur.");
  const res = await fetch(`${API}/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  }).catch((e) => {
    throw new AIError(`réseau: ${e}`, "Le service d'IA ne répond pas. Réessayez dans un instant.");
  });
  if (res.status === 404) return "not_found" as const;
  if (!res.ok) {
    const txt = await res.text();
    if (res.status === 429) throw new AIError(`429 ${txt}`, `Quota Google atteint (facturation non activée ou limite). Détail : ${txt.slice(0, 160)}`);
    let detail = txt.slice(0, 200);
    try { detail = (JSON.parse(txt) as { error?: { message?: string } }).error?.message?.slice(0, 200) ?? detail; } catch {}
    if (res.status === 403 || res.status === 401) {
      throw new AIError(`${res.status} ${txt}`, `La clé Google est refusée (accès ou facturation). Détail : ${detail}`);
    }
    throw new AIError(`${res.status} ${txt}`, `Le service d'IA a renvoyé une erreur (code ${res.status}). Détail : ${detail}`);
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
        systemInstruction: { parts: [{ text: analysisSystem(input.sector) }] },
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
      return { analysis: normalizeAnalysis(parsed.analysis), ideas: parsed.ideas.slice(0, 3).map(normalizeIdea), model };
    } catch {
      throw new AIError(`JSON invalide: ${text.slice(0, 300)}`, "L'analyse n'a pas abouti. Réessayez.");
    }
  },

  async editImage(input): Promise<ImageEditOutput> {
    const model = process.env.GEMINI_IMAGE_MODEL || "gemini-3-pro-image-preview";
    const json = await call(
      model,
      {
        contents: [
          {
            role: "user",
            parts: [...input.images.map((im) => ({ inlineData: { mimeType: im.mimeType, data: im.base64 } })), { text: input.instruction }],
          },
        ],
        generationConfig: { responseModalities: ["IMAGE"] },
      },
      170_000,
      "image",
    );
    const parts = json.candidates?.[0]?.content?.parts ?? [];
    for (const p of parts) {
      const d = p.inlineData ?? (p.inline_data ? { mimeType: p.inline_data.mime_type, data: p.inline_data.data } : undefined);
      if (d?.data) return { mimeType: d.mimeType || "image/png", base64: d.data, model };
    }
    throw new AIError(`pas d'image: ${JSON.stringify(json).slice(0, 300)}`, "L'image n'a pas pu être générée. Essayez de reformuler la consigne.");
  },
};
