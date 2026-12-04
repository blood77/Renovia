import Link from "next/link";
import { Card } from "@/components/ui";
import type { Idea } from "@/lib/ai/types";
import type { ReactNode } from "react";

const AXIS: Record<string, string> = {
  esthetique: "Esthétique", fonctionnelle: "Fonctionnelle", creative: "Créative", economique: "Économique",
};
const COMPLEXITY: Record<string, string> = { simple: "Simple", moyenne: "Moyenne", complexe: "Complexe" };

const euro = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} €`;

export function priceRange(idea: Idea, hourlyRate: number, marginPct: number) {
  const k = 1 + marginPct / 100;
  const min = (idea.materials_cost_min * k + idea.labor_hours_min * hourlyRate);
  const max = (idea.materials_cost_max * k + idea.labor_hours_max * hourlyRate);
  return { min, max };
}

function Section({ title, items }: { title: string; items: string[] }) {
  if (!items?.length) return null;
  return (
    <div>
      <h4 className="text-sm font-semibold text-stone-500">{title}</h4>
      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">{items.map((t, i) => <li key={i}>{t}</li>)}</ul>
    </div>
  );
}

export function IdeaCard({ idea, index, hourlyRate, marginPct, visual, estimateHref, finalPrice, selected, pdfHref, mailHref }: {
  idea: Idea; index: number; hourlyRate: number; marginPct: number; visual?: ReactNode;
  estimateHref?: string; finalPrice?: number | null; selected?: boolean; pdfHref?: string; mailHref?: string;
}) {
  const price = priceRange(idea, hourlyRate, marginPct);
  return (
    <Card className={`flex flex-col gap-4 ${selected ? "ring-2 ring-brand-500" : ""}`}>
      <div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full bg-brand-100 px-2.5 py-1 text-brand-700">Idée {index + 1} · {AXIS[idea.axis] ?? idea.axis}</span>
          <span className="rounded-full bg-stone-100 px-2.5 py-1 text-stone-700">Complexité : {COMPLEXITY[idea.complexity] ?? idea.complexity}</span>
        </div>
        <h3 className="mt-2 text-xl font-bold">{idea.name}</h3>
        <p className="mt-1 text-stone-700">{idea.description}</p>
      </div>

      {visual}

      <div className="rounded-xl bg-brand-50 p-4">
        <p className="text-sm text-stone-600">Prix indicatif HT (avec vos tarifs)</p>
        <p className="text-2xl font-bold text-brand-700">{euro(price.min)} – {euro(price.max)}</p>
        <p className="mt-1 text-xs text-stone-500">
          Matériaux {euro(idea.materials_cost_min)}–{euro(idea.materials_cost_max)} · {idea.labor_hours_min}–{idea.labor_hours_max} h de travail.
          Estimation de l&apos;IA, à vérifier : ce n&apos;est pas un devis.
        </p>
        {finalPrice != null && <p className="mt-2 font-semibold">Votre prix validé : {euro(finalPrice)} HT</p>}
        {estimateHref && (
          <Link href={estimateHref} className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-white px-4 py-2 text-sm font-semibold text-brand-700 shadow-sm ring-1 ring-brand-100 hover:bg-brand-50">
            {finalPrice != null || selected ? "Modifier mon estimation" : "Chiffrer cette idée"}
          </Link>
        )}
      </div>

      {pdfHref && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <a href={pdfHref} target="_blank" rel="noopener" className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600">
            Fiche commerciale PDF
          </a>
          {mailHref && (
            <a href={mailHref} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-stone-50">
              Préparer l&apos;email
            </a>
          )}
        </div>
      )}

      <p className="text-sm"><span className="font-semibold">Principe : </span>{idea.principle}</p>
      <p className="text-sm"><span className="font-semibold">Valeur pour le client : </span>{idea.client_value}</p>

      <div className="grid gap-3 sm:grid-cols-2">
        <Section title="Conservé" items={idea.kept} />
        <Section title="Modifié" items={idea.modified} />
        <Section title="Matériaux envisagés" items={idea.materials} />
        <Section title="Opérations" items={idea.operations} />
      </div>

      <details className="rounded-xl border border-stone-200 p-3">
        <summary className="cursor-pointer font-semibold">Faisabilité et points de vigilance</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Section title="Compétences" items={idea.skills} />
          <Section title="Outils" items={idea.tools} />
          <Section title="Difficultés prévisibles" items={idea.difficulties} />
          <Section title="À vérifier sur place" items={idea.human_checks} />
        </div>
        {idea.safety_warnings?.length > 0 && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">
            <p className="font-semibold">Sécurité : validation par un professionnel qualifié requise</p>
            <ul className="mt-1 list-disc pl-5">{idea.safety_warnings.map((t, i) => <li key={i}>{t}</li>)}</ul>
          </div>
        )}
        <p className="mt-3 text-xs text-stone-500">L&apos;IA ne certifie aucune faisabilité technique. Ces points sont des pistes à valider par vous.</p>
      </details>
    </Card>
  );
}
