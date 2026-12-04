// Les métiers sont de la configuration : ajouter un secteur = ajouter une entrée ici.
// Seul « mobilier » est actif dans le MVP.
export type Sector = {
  id: string;
  label: string;
  examples: string;
  active: boolean;
};

export const SECTORS: Sector[] = [
  { id: "mobilier", label: "Mobilier et objets", examples: "Commode, buffet, chaise, fauteuil, armoire, façades de cuisine", active: true },
  { id: "cuisine", label: "Cuisine et agencement", examples: "Modernisation de cuisine, rangements", active: false },
  { id: "batiment", label: "Bâtiment et rénovation", examples: "Pièces, salles de bains, façades", active: false },
  { id: "jardin", label: "Jardin et extérieur", examples: "Terrasses, jardins", active: false },
  { id: "automobile", label: "Automobile", examples: "Selleries, intérieurs", active: false },
  { id: "commerce", label: "Commerces", examples: "Boutiques, vitrines", active: false },
];

export function sectorLabel(id: string) {
  return SECTORS.find((s) => s.id === id)?.label ?? id;
}
