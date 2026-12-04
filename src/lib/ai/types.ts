// Contrat commun à tous les fournisseurs d'IA. Changer de fournisseur = écrire un nouvel adaptateur.

export type Analysis = {
  nature: string;
  observed: string[];   // ce que l'IA voit réellement
  assumed: string[];    // ce qu'elle suppose
  unknown: string[];    // ce qu'elle ne peut pas déterminer
  materials: string[];
  condition: string;
  style: string;
  modifiable: string[];
  to_keep: string[];
  questions: string[];  // questions complémentaires à poser au client
};

export type Idea = {
  name: string;
  axis: "esthetique" | "fonctionnelle" | "creative" | "economique";
  description: string;
  principle: string;
  kept: string[];
  modified: string[];
  materials: string[];
  operations: string[];
  difficulties: string[];
  materials_cost_min: number; // € HT, indicatif
  materials_cost_max: number;
  labor_hours_min: number;
  labor_hours_max: number;
  complexity: "simple" | "moyenne" | "complexe";
  client_value: string;
  skills: string[];
  tools: string[];
  human_checks: string[];      // points à vérifier par un professionnel
  safety_warnings: string[];
  image_instruction: string;   // consigne (en anglais) pour générer le visuel
};

export type AnalysisInput = {
  images: { mimeType: string; base64: string }[];
  description: string | null;
  keepElements: string | null;
  dimensions: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  constraints: string | null;
  answers: string | null;   // réponses de l'artisan aux questions précédentes
  hourlyRate: number;
  sector?: string | null;   // métier de l'artisan (voir lib/sectors)
};

export type AnalysisOutput = { analysis: Analysis; ideas: Idea[]; model: string };

export type ImageEditInput = {
  // Une ou plusieurs images, dans l'ordre décrit par l'instruction (ex. 1 = photo d'origine, 2 = version actuelle).
  images: { mimeType: string; base64: string }[];
  instruction: string;
};

export type ImageEditOutput = { mimeType: string; base64: string; model: string };

export interface AIProvider {
  name: string;
  analyze(input: AnalysisInput): Promise<AnalysisOutput>;
  editImage(input: ImageEditInput): Promise<ImageEditOutput>;
}

export class AIError extends Error {
  constructor(message: string, public userMessage: string) {
    super(message);
  }
}
