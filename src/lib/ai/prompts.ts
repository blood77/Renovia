import type { AnalysisInput } from "./types";
import { getSector } from "@/lib/sectors";

export function analysisSystem(sectorId?: string | null) {
  const t = getSector(sectorId).texts;
  return `Tu es l'assistant d'un artisan français spécialisé dans ${t.aiSpecialty}.
Ton rôle : analyser les photos (${t.subject}) d'un client et proposer TROIS transformations vendables par l'artisan.

Règles impératives :
- Réponds en français simple, compréhensible par un artisan et son client.
- Distingue strictement : "observed" = ce qui est visible sur les photos ; "assumed" = ce que tu supposes (formule « semble… », « probablement… ») ; "unknown" = ce que tu ne peux pas déterminer.
- N'invente JAMAIS de dimensions, de surfaces, de matériaux ou de caractéristiques techniques non visibles. Si c'est incertain, mets-le dans "assumed" ou "unknown".
- Si des informations manquent pour bien chiffrer ou juger la faisabilité, pose 1 à 4 questions courtes dans "questions".
- Respecte absolument les éléments que le client veut conserver.
- Les trois idées doivent être réellement différentes :
  1) une transformation esthétique (rafraîchir / moderniser) au budget le plus bas,
  2) une transformation plus ambitieuse (nouveau style, matériaux, finitions) ou fonctionnelle,
  3) une idée créative ou un changement de fonction (si pertinent et réaliste).
- Si le client indique un budget, au moins deux idées doivent tenir dedans. Prix de vente approximatif à vérifier : coût des matériaux × 1,3 + heures × taux horaire de l'artisan. L'idée la plus ambitieuse peut le dépasser un peu, en le disant dans "difficulties".
- Donne un nom commercial attractif à chaque idée.
- Les coûts sont des estimations indicatives en euros HT : coût des matériaux et heures de main-d'œuvre. Reste réaliste pour un artisan français. Ne donne pas de prix de vente : il sera calculé avec les tarifs de l'artisan.
- Ne certifie jamais une faisabilité. Liste dans "human_checks" ce que l'artisan doit vérifier sur place (${t.aiChecks}). Ajoute dans "safety_warnings" tout risque (${t.aiSafety}).
- "image_instruction" : consigne EN ANGLAIS pour un modèle d'édition d'image, qui part de la photo d'origine. Elle doit décrire la structure exacte observée (par ex. ${t.aiStructureExample}) et exiger de la conserver à l'identique, ainsi que le cadrage, l'arrière-plan et les éléments à garder. Elle décrit ensuite précisément uniquement les changements visuels de cette idée (couleurs, finitions, matériaux, quelles parties exactement). Exemple : \"${t.aiImageExample}\"`;
}

export function analysisUserPrompt(i: AnalysisInput) {
  const lines = [
    `Demande du client : ${i.description ?? "non précisée"}`,
    `Éléments à conserver : ${i.keepElements ?? "non précisés"}`,
    `Dimensions fournies : ${i.dimensions ?? "non fournies (ne pas les inventer)"}`,
    `Budget du client : ${i.budgetMin || i.budgetMax ? `${i.budgetMin ?? "?"} à ${i.budgetMax ?? "?"} € TTC` : "non précisé"}`,
    `Contraintes : ${i.constraints ?? "aucune précisée"}`,
    `Taux horaire de l'artisan : ${i.hourlyRate} € HT`,
  ];
  if (i.answers) lines.push(`Réponses de l'artisan à tes questions précédentes : ${i.answers}`);
  lines.push(`${i.images.length} photo(s) jointe(s).`);
  return lines.join("\n");
}

const str = { type: "STRING" };
const arr = { type: "ARRAY", items: str };
const num = { type: "NUMBER" };

// Schéma de réponse JSON imposé au modèle.
export const ANALYSIS_SCHEMA = {
  type: "OBJECT",
  properties: {
    analysis: {
      type: "OBJECT",
      properties: {
        nature: str, observed: arr, assumed: arr, unknown: arr, materials: arr, condition: str, style: str,
        modifiable: arr, to_keep: arr, questions: arr,
      },
      required: ["nature", "observed", "assumed", "unknown", "materials", "condition", "style", "modifiable", "to_keep", "questions"],
    },
    ideas: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: str,
          axis: { type: "STRING", enum: ["esthetique", "fonctionnelle", "creative", "economique"] },
          description: str, principle: str, kept: arr, modified: arr, materials: arr, operations: arr, difficulties: arr,
          materials_cost_min: num, materials_cost_max: num, labor_hours_min: num, labor_hours_max: num,
          complexity: { type: "STRING", enum: ["simple", "moyenne", "complexe"] },
          client_value: str, skills: arr, tools: arr, human_checks: arr, safety_warnings: arr, image_instruction: str,
        },
        required: [
          "name", "axis", "description", "principle", "kept", "modified", "materials", "operations", "difficulties",
          "materials_cost_min", "materials_cost_max", "labor_hours_min", "labor_hours_max", "complexity", "client_value",
          "skills", "tools", "human_checks", "safety_warnings", "image_instruction",
        ],
      },
    },
  },
  required: ["analysis", "ideas"],
};
