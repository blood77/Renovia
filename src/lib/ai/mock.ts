import "server-only";
import type { AIProvider, Idea } from "./types";

// Fournisseur factice UNIQUEMENT pour les tests automatiques en local (AI_PROVIDER=mock).
// Il ne fait aucun appel réseau et ne coûte rien. Jamais activé en production.
const idea = (n: number, axis: Idea["axis"]): Idea => ({
  name: `Idée de test ${n}`, axis, description: "Description de test.", principle: "Principe de test.",
  kept: ["Structure"], modified: ["Façades"], materials: ["Peinture"], operations: ["Poncer", "Peindre"],
  difficulties: ["Aucune"], materials_cost_min: 40 * n, materials_cost_max: 60 * n, labor_hours_min: 4 * n,
  labor_hours_max: 6 * n, complexity: n === 1 ? "simple" : n === 2 ? "moyenne" : "complexe",
  client_value: "Valeur de test.", skills: ["Peinture"], tools: ["Ponceuse"], human_checks: ["Vérifier le bois"],
  safety_warnings: n === 3 ? ["Test de sécurité"] : [], image_instruction: "Keep the same object. Test.",
});

export const mock: AIProvider = {
  name: "mock",
  async analyze() {
    return {
      model: "mock",
      analysis: {
        nature: "Commode (test)", observed: ["Trois tiroirs"], assumed: ["Bois massif probablement"],
        unknown: ["Dimensions exactes"], materials: ["Bois"], condition: "Bon état apparent", style: "Années 70",
        modifiable: ["Façades"], to_keep: ["Plateau"], questions: ["Quelles sont les dimensions ?"],
      },
      ideas: [idea(1, "esthetique"), idea(2, "fonctionnelle"), idea(3, "creative")],
    };
  },
  async editImage(input) {
    const last = input.images[input.images.length - 1];
    return { mimeType: last.mimeType, base64: last.base64, model: "mock" };
  },
};
