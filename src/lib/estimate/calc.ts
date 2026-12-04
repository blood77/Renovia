// Calcul de l'estimation : volontairement simple et transparent pour l'artisan.
export type Line = { kind: "materiau" | "consommable" | "frais"; label: string; qty: number; unit: number };
export type EstimateData = {
  lines: Line[];
  hours: number;
  hourly_rate: number;
  travel: number;
  margin_pct: number; // marge appliquée sur les achats (matériaux, consommables, frais)
  vat_pct: number;
};

const n = (v: number) => (Number.isFinite(v) ? v : 0);

export function compute(d: EstimateData) {
  const sum = (k: Line["kind"]) => d.lines.filter((l) => l.kind === k).reduce((s, l) => s + n(l.qty) * n(l.unit), 0);
  const materials = sum("materiau");
  const consumables = sum("consommable");
  const extras = sum("frais");
  const purchases = materials + consumables + extras;
  const labor = n(d.hours) * n(d.hourly_rate);
  const travel = n(d.travel);
  const totalCost = purchases + travel;          // ce que l'artisan dépense (hors son temps)
  const suggested = purchases * (1 + n(d.margin_pct) / 100) + labor + travel; // prix de vente HT suggéré
  return { materials, consumables, extras, purchases, labor, travel, totalCost, suggested };
}

export function withVat(ht: number, vat: number) {
  return ht * (1 + n(vat) / 100);
}

export const eur = (v: number) =>
  v.toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 2 });
