import type { Analysis, Idea } from "./types";

// Les modèles d'IA ne respectent pas toujours parfaitement le format demandé.
// On remet chaque champ au bon type pour que l'affichage ne plante jamais.
const arr = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => String(x ?? "")).filter(Boolean) : typeof v === "string" && v ? [v] : [];
const str = (v: unknown, d = ""): string => (typeof v === "string" ? v : v == null ? d : String(v));
const num = (v: unknown): number => {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(",", ".").replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

export function normalizeAnalysis(a: unknown): Analysis {
  const o = (a && typeof a === "object" ? a : {}) as Record<string, unknown>;
  return {
    nature: str(o.nature, "Projet"), observed: arr(o.observed), assumed: arr(o.assumed), unknown: arr(o.unknown),
    materials: arr(o.materials), condition: str(o.condition), style: str(o.style), modifiable: arr(o.modifiable),
    to_keep: arr(o.to_keep), questions: arr(o.questions),
  };
}

export function normalizeIdea(i: unknown): Idea {
  const o = (i && typeof i === "object" ? i : {}) as Record<string, unknown>;
  const axis = ["esthetique", "fonctionnelle", "creative", "economique"].includes(str(o.axis)) ? (o.axis as Idea["axis"]) : "esthetique";
  const complexity = ["simple", "moyenne", "complexe"].includes(str(o.complexity)) ? (o.complexity as Idea["complexity"]) : "moyenne";
  const mMin = num(o.materials_cost_min), mMax = Math.max(num(o.materials_cost_max), mMin);
  const hMin = num(o.labor_hours_min), hMax = Math.max(num(o.labor_hours_max), hMin);
  return {
    name: str(o.name, "Proposition"), axis, description: str(o.description), principle: str(o.principle),
    kept: arr(o.kept), modified: arr(o.modified), materials: arr(o.materials), operations: arr(o.operations),
    difficulties: arr(o.difficulties), materials_cost_min: mMin, materials_cost_max: mMax,
    labor_hours_min: hMin, labor_hours_max: hMax, complexity, client_value: str(o.client_value),
    skills: arr(o.skills), tools: arr(o.tools), human_checks: arr(o.human_checks), safety_warnings: arr(o.safety_warnings),
    image_instruction: str(o.image_instruction, "Keep the exact same object. Refresh its finish."),
  };
}
