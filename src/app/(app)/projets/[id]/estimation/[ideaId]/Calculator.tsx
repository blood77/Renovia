"use client";
import { useMemo, useState, useTransition } from "react";
import { Button, Card, Field, Input, Notice, inputClass } from "@/components/ui";
import { compute, eur, withVat, type EstimateData, type Line } from "@/lib/estimate/calc";
import { saveEstimate } from "../actions";

const KIND_LABEL: Record<Line["kind"], string> = { materiau: "Matériau", consommable: "Consommable", frais: "Frais" };

export function Calculator({ projectId, ideaId, initial, initialFinal, initialDelay }: {
  projectId: string; ideaId: string; initial: EstimateData; initialFinal: number | null; initialDelay: string;
}) {
  const [d, setD] = useState<EstimateData>(initial);
  const [finalPrice, setFinalPrice] = useState<string>(initialFinal != null ? String(initialFinal) : "");
  const [delay, setDelay] = useState(initialDelay);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const r = useMemo(() => compute(d), [d]);
  const final = finalPrice.trim() === "" ? null : Number(finalPrice.replace(",", "."));
  const priceForMargin = final ?? r.suggested;
  const margin = priceForMargin - r.totalCost;

  const setLine = (i: number, patch: Partial<Line>) =>
    setD((x) => ({ ...x, lines: x.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) }));
  const num = (v: string) => Number(v.replace(",", ".")) || 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Fournitures et frais</h2>
          <div className="space-y-3">
            {d.lines.map((l, i) => (
              <div key={i} className="space-y-2 rounded-xl border border-stone-200 p-3">
                <Input aria-label="Désignation" value={l.label} onChange={(e) => setLine(i, { label: e.target.value })} placeholder="Désignation (ex. peinture acrylique 2 L)" />
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_90px_120px_auto] sm:items-center">
                  <select aria-label="Type" value={l.kind} onChange={(e) => setLine(i, { kind: e.target.value as Line["kind"] })} className={`${inputClass} col-span-2 sm:col-span-1`}>
                    {Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <Input aria-label="Quantité" type="number" min={0} step="any" value={l.qty} onChange={(e) => setLine(i, { qty: num(e.target.value) })} />
                  <Input aria-label="Prix unitaire HT" type="number" min={0} step="any" value={l.unit} onChange={(e) => setLine(i, { unit: num(e.target.value) })} />
                  <button type="button" aria-label="Supprimer la ligne" onClick={() => setD((x) => ({ ...x, lines: x.lines.filter((_, j) => j !== i) }))}
                    className="col-span-2 rounded-lg px-3 py-2 text-sm text-red-700 hover:bg-red-50 sm:col-span-1">Supprimer</button>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-stone-500">Pour chaque ligne : désignation, type, quantité, prix unitaire HT (votre prix fournisseur).</p>
          <Button type="button" variant="secondary" className="mt-4"
            onClick={() => setD((x) => ({ ...x, lines: [...x.lines, { kind: "materiau", label: "", qty: 1, unit: 0 }] }))}>
            + Ajouter une ligne
          </Button>
        </Card>

        <Card>
          <h2 className="mb-4 text-lg font-semibold">Main-d&apos;œuvre et réglages</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Temps de travail (heures)"><Input type="number" min={0} step="0.5" value={d.hours} onChange={(e) => setD({ ...d, hours: num(e.target.value) })} /></Field>
            <Field label="Taux horaire (€ HT)"><Input type="number" min={0} step="0.5" value={d.hourly_rate} onChange={(e) => setD({ ...d, hourly_rate: num(e.target.value) })} /></Field>
            <Field label="Déplacement (€ HT)"><Input type="number" min={0} value={d.travel} onChange={(e) => setD({ ...d, travel: num(e.target.value) })} /></Field>
            <Field label="Marge sur fournitures (%)"><Input type="number" min={0} value={d.margin_pct} onChange={(e) => setD({ ...d, margin_pct: num(e.target.value) })} /></Field>
            <Field label="TVA (%)"><Input type="number" min={0} step="0.1" value={d.vat_pct} onChange={(e) => setD({ ...d, vat_pct: num(e.target.value) })} /></Field>
            <Field label="Délai indicatif"><Input value={delay} onChange={(e) => setDelay(e.target.value)} placeholder="2 à 3 semaines" /></Field>
          </div>
        </Card>
      </div>

      <Card className="h-fit space-y-3 lg:sticky lg:top-4">
        <h2 className="text-lg font-semibold">Récapitulatif HT</h2>
        <Row label="Matériaux" value={r.materials} />
        <Row label="Consommables" value={r.consumables} />
        <Row label="Frais annexes" value={r.extras} />
        <Row label="Déplacement" value={r.travel} />
        <Row label="Main-d'œuvre" value={r.labor} />
        <div className="border-t border-stone-200 pt-3"><Row label="Coût des achats (hors votre temps)" value={r.totalCost} /></div>
        <Row label="Prix de vente suggéré" value={r.suggested} strong />
        <Field label="Prix final validé par vous (€ HT)" hint="Laissez vide pour garder le prix suggéré.">
          <Input aria-label="Prix final" type="number" min={0} step="any" value={finalPrice} onChange={(e) => setFinalPrice(e.target.value)} placeholder={r.suggested.toFixed(2)} />
        </Field>
        <Row label="Marge brute prévisionnelle" value={margin} />
        <Row label={`Prix TTC (TVA ${d.vat_pct} %)`} value={withVat(priceForMargin, d.vat_pct)} strong />
        <p className="text-xs text-stone-500">Les montants proposés par l&apos;IA sont indicatifs. Le prix final est le vôtre : ce n&apos;est pas un devis ferme.</p>
        {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
        <Button type="button" className="w-full" disabled={pending} onClick={() => start(async () => {
          const res = await saveEstimate({ projectId, ideaId, data: d, finalPrice: final != null && Number.isFinite(final) ? final : null, delay });
          setMsg(res.error ? { tone: "error", text: res.error } : { tone: "success", text: "Estimation enregistrée." });
        })}>
          {pending ? "Enregistrement…" : "Enregistrer l'estimation"}
        </Button>
      </Card>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${strong ? "text-lg font-bold text-brand-700" : "text-sm"}`}>
      <span>{label}</span><span className="tabular-nums">{eur(value)}</span>
    </div>
  );
}
