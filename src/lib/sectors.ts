// Les métiers sont de la configuration : ajouter un secteur = ajouter une entrée ici.
// Chaque secteur actif fournit ses textes d'interface et ses consignes pour l'IA.

export type SectorTexts = {
  /** « le meuble », « l'extérieur » : sujet des photos, avec article. */
  subject: string;
  /** « du meuble », « de l'extérieur ». */
  ofSubject: string;
  /** « votre meuble », « votre extérieur ». */
  yourSubject: string;
  landingTag: string;
  titlePlaceholder: string;
  publicTitle: string;
  keepPlaceholder: string;
  descriptionPlaceholder: string;
  dimensionsLabel: string;
  dimensionsPlaceholder: string;
  /** Spécialité de l'artisan, pour l'IA (français). */
  aiSpecialty: string;
  /** Exemples de points à vérifier sur place, pour l'IA. */
  aiChecks: string;
  aiSafety: string;
  /** Exemple de structure à décrire dans image_instruction. */
  aiStructureExample: string;
  aiImageExample: string;
  /** Règles anglaises ajoutées à chaque génération d'image. */
  imageRules: string;
  /** « furniture craftsman », « landscaper ». */
  imageCraftsman: string;
  imageSubject: string;
};

export type Sector = {
  id: string;
  label: string;
  examples: string;
  active: boolean;
  texts?: SectorTexts;
};

const MOBILIER: SectorTexts = {
  subject: "le meuble",
  ofSubject: "du meuble",
  yourSubject: "votre meuble",
  landingTag: "meubles",
  titlePlaceholder: "Commode de Mme Martin",
  publicTitle: "Votre meuble peut changer de vie",
  keepPlaceholder: "Les poignées, le plateau…",
  descriptionPlaceholder: "Ex. : moderniser cette commode, couleur claire, garder un côté bois…",
  dimensionsLabel: "Dimensions",
  dimensionsPlaceholder: "Ex. : 120 × 50 × 85 cm",
  aiSpecialty: "la transformation de meubles (relooking, restauration, tapisserie, ébénisterie, peinture sur meubles)",
  aiChecks: "solidité, état du bois sous la finition, présence de vers, plomb dans d'anciennes peintures…",
  aiSafety: "électricité si ajout d'éclairage, stabilité, produits chimiques de décapage, etc.",
  aiStructureExample: "« 10 drawers arranged in 2 columns of 5 », nombre de portes, moulures, pieds",
  aiImageExample:
    "Keep the exact same dresser, same shape, proportions, camera angle and background. Keep the brass handles unchanged. Repaint the drawer fronts in matte sage green and lighten the oak top to a natural light finish. Photorealistic.",
  imageRules:
    " STRICT RULES: keep exactly the same piece of furniture with the same structure: same overall shape and proportions, " +
    "same number of drawers and doors, same arrangement of drawers (same rows and columns), same panel divisions, same mouldings, " +
    "same feet and base, same handles in the same positions unless the instruction explicitly changes them. " +
    "Keep the same camera angle, framing, lighting and background. Only change colors, finishes and materials as described. " +
    "Photorealistic, professional product photo quality.",
  imageCraftsman: "furniture craftsman",
  imageSubject: "the client's real furniture",
};

const JARDIN: SectorTexts = {
  subject: "l'espace extérieur",
  ofSubject: "de l'espace extérieur",
  yourSubject: "votre extérieur",
  landingTag: "jardins et extérieurs",
  titlePlaceholder: "Jardin de M. Durand",
  publicTitle: "Votre extérieur peut changer de visage",
  keepPlaceholder: "Le grand arbre, la haie, la terrasse en pierre…",
  descriptionPlaceholder: "Ex. : transformer ce coin de pelouse en terrasse avec un espace repas, peu d'entretien…",
  dimensionsLabel: "Surface ou dimensions",
  dimensionsPlaceholder: "Ex. : environ 40 m², 8 × 5 m",
  aiSpecialty:
    "l'aménagement de jardins et d'extérieurs (paysagisme, terrasses bois ou dalles, allées, clôtures, massifs et plantations, gazon, éclairage extérieur, petits ouvrages)",
  aiChecks:
    "nature du sol et drainage, pente, réseaux enterrés (eau, gaz, électricité), exposition au soleil, accès pour les engins, règles d'urbanisme et de mitoyenneté, état des arbres existants…",
  aiSafety:
    "électricité extérieure (norme, protection différentielle), proximité des réseaux enterrés, arbres à abattre ou élaguer, travail en hauteur, stabilité des murets, etc.",
  aiStructureExample:
    "« the house wall on the left with one window, a wooden fence at the back, a large tree on the right », surface approximative, pente",
  aiImageExample:
    "Keep the exact same garden, same house, fences, trees, camera angle, perspective and sky. Keep the large oak tree on the right unchanged. Replace the lawn in the foreground with a light composite wood deck of about the same width as the house wall, add a teak table with four chairs and low lavender beds along the deck edge. Photorealistic.",
  imageRules:
    " STRICT RULES: keep exactly the same place: same house and buildings, same walls, windows and doors, same fences and boundaries, " +
    "same existing trees and large plants unless the instruction explicitly changes them, same ground slope and terrain shape, same neighbouring elements. " +
    "Keep the same camera angle, perspective, framing, lighting, season and sky. Keep realistic scale: new elements must fit the real dimensions of the space. " +
    "Only change or add what is described. New elements must be fully integrated in the scene: correct perspective and scale, real contact with the ground, matching light direction, cast shadows and color temperature, natural materials with realistic texture and wear, so it looks like a real photo taken after the work, not a pasted 3D object. " +
    "Photorealistic, professional landscape design photo quality.",
  imageCraftsman: "landscaper",
  imageSubject: "the client's real garden or outdoor space",
};

const CUISINE: SectorTexts = {
  subject: "la cuisine",
  ofSubject: "de la cuisine",
  yourSubject: "votre cuisine",
  landingTag: "cuisines",
  titlePlaceholder: "Cuisine de Mme Leroy",
  publicTitle: "Votre cuisine peut changer de style",
  keepPlaceholder: "Le plan de travail, l'électroménager, le carrelage…",
  descriptionPlaceholder: "Ex. : moderniser les façades, plus de rangements, garder le plan de travail…",
  dimensionsLabel: "Dimensions",
  dimensionsPlaceholder: "Ex. : linéaire de 3,20 m, hauteur sous plafond 2,50 m",
  aiSpecialty:
    "la rénovation et l'agencement de cuisines (relooking ou remplacement de façades, plans de travail, crédences, poignées, rangements, îlots, éclairage)",
  aiChecks:
    "état des caissons et de l'humidité sous l'évier, aplomb des murs, arrivées d'eau et d'évacuation, circuits électriques et prises, ventilation de la hotte, dimensions exactes de l'électroménager…",
  aiSafety:
    "électricité et plomberie (intervention d'un professionnel qualifié), gaz, poids des éléments hauts, produits de ponçage ou de laquage, etc.",
  aiStructureExample:
    "« L-shaped kitchen, 6 lower cabinets and 4 upper cabinets, sink under the window, oven column on the right »",
  aiImageExample:
    "Keep the exact same kitchen, same layout, same number and size of cabinets, same appliances, window, walls, camera angle and lighting. Keep the white countertop unchanged. Repaint the cabinet fronts in matte deep blue, replace the handles with thin black bar handles and add a light wood herringbone backsplash. Photorealistic.",
  imageRules:
    " STRICT RULES: keep exactly the same room and the same kitchen layout: same number, size and position of cabinets, drawers and doors, " +
    "same appliances in the same places, same sink, window, doors, walls and ceiling, same floor unless the instruction explicitly changes it. " +
    "Keep the same camera angle, framing, perspective and lighting. Only change colors, finishes, materials and elements as described. " +
    "New elements must match the room lighting, reflections and shadows, so it looks like a real photo taken after the work. Photorealistic, professional interior design photo quality.",
  imageCraftsman: "kitchen fitter",
  imageSubject: "the client's real kitchen",
};

export const SECTORS: Sector[] = [
  { id: "mobilier", label: "Mobilier et objets", examples: "Commode, buffet, chaise, fauteuil, armoire", active: true, texts: MOBILIER },
  { id: "jardin", label: "Jardin et extérieur", examples: "Terrasses, jardins, allées, clôtures, massifs", active: true, texts: JARDIN },
  { id: "cuisine", label: "Cuisine et agencement", examples: "Façades, plans de travail, crédences, rangements", active: true, texts: CUISINE },
  { id: "batiment", label: "Bâtiment et rénovation", examples: "Pièces, salles de bains, façades", active: false },
  { id: "automobile", label: "Automobile", examples: "Selleries, intérieurs", active: false },
  { id: "commerce", label: "Commerces", examples: "Boutiques, vitrines", active: false },
];

export const ACTIVE_SECTORS = SECTORS.filter((s) => s.active);

/** Secteur actif correspondant à l'identifiant ; « mobilier » par défaut. */
export function getSector(id: string | null | undefined): Sector & { texts: SectorTexts } {
  const s = SECTORS.find((x) => x.id === id && x.active && x.texts) ?? SECTORS[0];
  return s as Sector & { texts: SectorTexts };
}

export function sectorLabel(id: string) {
  return SECTORS.find((s) => s.id === id)?.label ?? id;
}
